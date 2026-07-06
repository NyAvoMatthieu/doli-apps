package com.doliapp.service;

import com.doliapp.model.ImportLog;
import com.doliapp.model.Paiement;
import com.doliapp.model.Salaire;
import com.doliapp.repository.ImportLogRepository;
import com.doliapp.repository.PaiementRepository;
import com.doliapp.repository.SalaireRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

@Service
@RequiredArgsConstructor
@Slf4j
public class ImportService {

    private final SalaireRepository salaireRepository;
    private final PaiementRepository paiementRepository;
    private final ImportLogRepository importLogRepository;

    @Value("${app.images.upload-dir}")
    private String uploadDir;

    // ================================================================
    //  CSV Import — Feuille1 = employés, Feuille2 = salaires
    // ================================================================

    @Transactional
    public Map<String, Object> importCSV(MultipartFile file1, MultipartFile file2) {
        List<String> errors = new ArrayList<>();
        int totalSalaires = 0;

        try {
            // Détecter lequel est la feuille employés et lequel est la feuille salaires
            String content1 = readContent(file1);
            String content2 = readContent(file2);

            String employesContent, salairesContent;
            String employesName, salairesName;

            if (content1.startsWith("ref_employe")) {
                employesContent = content1;
                employesName = file1.getOriginalFilename();
                salairesContent = content2;
                salairesName = file2.getOriginalFilename();
            } else {
                employesContent = content2;
                employesName = file2.getOriginalFilename();
                salairesContent = content1;
                salairesName = file1.getOriginalFilename();
            }

            // Parser les employés : ref_employe -> {nom, genre}
            Map<String, Map<String, String>> employes = parseEmployes(employesContent, errors);
            log.info("Employés parsés : {}", employes.size());

            // Parser et persister les salaires
            totalSalaires = parseSalaires(salairesContent, employes, errors);
            log.info("Salaires importés : {}", totalSalaires);

        } catch (Exception e) {
            log.error("Erreur import CSV", e);
            errors.add("Erreur générale : " + e.getMessage());
        }

        saveLog("CSV", file1.getOriginalFilename() + " + " + file2.getOriginalFilename(),
                totalSalaires, errors);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("rowsImported", totalSalaires);
        result.put("errors", errors);
        result.put("status", errors.isEmpty() ? "SUCCESS" : (totalSalaires > 0 ? "PARTIAL" : "ERROR"));
        return result;
    }

    private Map<String, Map<String, String>> parseEmployes(String content, List<String> errors) throws Exception {
        Map<String, Map<String, String>> employes = new LinkedHashMap<>();
        String[] lines = content.split("\n");
        if (lines.length < 2) return employes;

        // header: ref_employe,nom,genre,identifiant,mdp,heure_travail_semaine
        for (int i = 1; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.isEmpty()) continue;
            try {
                List<String> cols = parseCsvLine(line);
                if (cols.size() < 3) continue;
                String ref = cols.get(0).trim();
                String nom = cols.get(1).trim();
                String genre = cols.get(2).trim(); // homme / femme
                Map<String, String> emp = new HashMap<>();
                emp.put("nom", nom);
                emp.put("genre", genre);
                employes.put(ref, emp);
            } catch (Exception e) {
                errors.add("Employé ligne " + (i + 1) + " : " + e.getMessage());
            }
        }
        return employes;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public int parseSalaires(String content, Map<String, Map<String, String>> employes, List<String> errors) throws Exception {
        int count = 0;
        String[] lines = content.split("\n");
        if (lines.length < 2) return 0;

        // header: ref_salaire,ref_employe,date_debut,date_fin,montant,paiement
        for (int i = 1; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.isEmpty()) continue;
            try {
                List<String> cols = parseCsvLine(line);
                if (cols.size() < 5) {
                    errors.add("Salaire ligne " + (i + 1) + " : pas assez de colonnes (" + cols.size() + ")");
                    continue;
                }

                String refEmploye = cols.get(1).trim();
                Map<String, String> emp = employes.getOrDefault(refEmploye, Map.of());

                // Montant : peut contenir une virgule comme séparateur décimal
                String montantStr = cols.get(4).trim().replace(",", ".");
                double montant = Double.parseDouble(montantStr);

                LocalDate dateFin = parseDate(cols.get(3).trim());

                Salaire salaire = new Salaire();
                salaire.setNom(emp.getOrDefault("nom", "Employé " + refEmploye));
                salaire.setPrenom("");
                salaire.setGenre(capitalizeGenre(emp.getOrDefault("genre", "homme")));
                salaire.setPoste("—");
                salaire.setSalaireBrut(montant);
                salaire.setDateReglement(dateFin);

                Salaire saved = salaireRepository.save(salaire);

                // Parser les paiements : {["dd/mm/yy",montant],["dd/mm/yy",montant]}
                if (cols.size() >= 6) {
                    String paiementStr = cols.get(5).trim();
                    if (!paiementStr.isEmpty()) {
                        List<Paiement> paiements = parsePaiements(paiementStr, saved);
                        paiementRepository.saveAll(paiements);
                    }
                }

                count++;
            } catch (Exception e) {
                errors.add("Salaire ligne " + (i + 1) + " : " + e.getMessage());
                log.warn("Erreur ligne salaire {}: {}", i + 1, e.getMessage());
            }
        }
        return count;
    }

    /**
     * Parse le format custom : {["08/03/26",890],["08/03/26",300]}
     */
    private List<Paiement> parsePaiements(String raw, Salaire salaire) {
        List<Paiement> result = new ArrayList<>();
        // Regex pour extraire chaque paire ["date",montant]
        Pattern p = Pattern.compile("\\[\"([^\"]+)\",([\\d.,]+)\\]");
        Matcher m = p.matcher(raw);
        while (m.find()) {
            String dateStr = m.group(1).trim();
            String montantStr = m.group(2).trim().replace(",", ".");
            try {
                Paiement paiement = new Paiement();
                paiement.setSalaire(salaire);
                paiement.setMontant(Double.parseDouble(montantStr));
                paiement.setDateReglement(parseDate(dateStr));
                result.add(paiement);
            } catch (Exception e) {
                log.warn("Paiement ignoré (parse) : {} / {} — {}", dateStr, montantStr, e.getMessage());
            }
        }
        return result;
    }

    /**
     * Parser CSV robuste : gère les guillemets doublés ("") et les virgules dans les valeurs.
     */
    private List<String> parseCsvLine(String line) {
        List<String> result = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;
        int i = 0;
        while (i < line.length()) {
            char c = line.charAt(i);
            if (c == '"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    current.append('"');
                    i += 2;
                    continue;
                }
                inQuotes = !inQuotes;
            } else if (c == ',' && !inQuotes) {
                result.add(current.toString());
                current = new StringBuilder();
            } else {
                current.append(c);
            }
            i++;
        }
        result.add(current.toString());
        return result;
    }

    private String readContent(MultipartFile file) throws IOException {
        return new String(file.getBytes(), StandardCharsets.UTF_8)
                .replace("\r\n", "\n")
                .replace("\r", "\n");
    }

    private LocalDate parseDate(String s) {
        s = s.trim();
        List<DateTimeFormatter> formats = List.of(
                DateTimeFormatter.ofPattern("dd/MM/yyyy"),
                DateTimeFormatter.ofPattern("dd/MM/yy"),
                DateTimeFormatter.ofPattern("yyyy-MM-dd"),
                DateTimeFormatter.ofPattern("dd-MM-yyyy")
        );
        for (DateTimeFormatter fmt : formats) {
            try { return LocalDate.parse(s, fmt); } catch (DateTimeParseException ignored) {}
        }
        throw new IllegalArgumentException("Date invalide : " + s);
    }

    private String capitalizeGenre(String genre) {
        if (genre == null || genre.isEmpty()) return "Homme";
        String lower = genre.toLowerCase();
        return Character.toUpperCase(lower.charAt(0)) + lower.substring(1);
    }

    private void saveLog(String type, String fileName, int rows, List<String> errors) {
        try {
            ImportLog log2 = ImportLog.builder()
                    .type(type)
                    .fileName(fileName)
                    .rowsImported(rows)
                    .status(errors.isEmpty() ? "SUCCESS" : (rows > 0 ? "PARTIAL" : "ERROR"))
                    .message(errors.isEmpty() ? "Import réussi" : String.join(" | ", errors.subList(0, Math.min(errors.size(), 5))))
                    .importedAt(LocalDateTime.now())
                    .build();
            importLogRepository.save(log2);
        } catch (Exception e) {
            log.error("Impossible de sauvegarder le log d'import", e);
        }
    }

    // ================================================================
    //  ZIP Import
    // ================================================================

    @Transactional
    public Map<String, Object> importZIP(MultipartFile zipFile) {
        int imagesStored = 0;
        List<String> errors = new ArrayList<>();

        try {
            Path dir = Paths.get(uploadDir);
            Files.createDirectories(dir);

            try (ZipInputStream zis = new ZipInputStream(zipFile.getInputStream())) {
                ZipEntry entry;
                while ((entry = zis.getNextEntry()) != null) {
                    if (entry.isDirectory()) { zis.closeEntry(); continue; }

                    String entryName = Paths.get(entry.getName()).getFileName().toString();
                    String lower = entryName.toLowerCase();

                    if (!lower.matches(".+\\.(jpg|jpeg|png|gif|webp|bmp)")) {
                        zis.closeEntry();
                        continue;
                    }

                    Path dest = dir.resolve(entryName);
                    Files.copy(zis, dest, StandardCopyOption.REPLACE_EXISTING);
                    imagesStored++;
                    tryLinkImageToSalaire(entryName, entryName);
                    zis.closeEntry();
                }
            }
        } catch (Exception e) {
            errors.add("Erreur ZIP : " + e.getMessage());
            log.error("Erreur import ZIP", e);
        }

        saveLog("ZIP", zipFile.getOriginalFilename(), imagesStored, errors);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("imagesStored", imagesStored);
        result.put("errors", errors);
        result.put("status", errors.isEmpty() ? "SUCCESS" : "ERROR");
        return result;
    }

    private void tryLinkImageToSalaire(String fileName, String relativePath) {
        try {
            String base = fileName.replaceAll("\\.[^.]+$", "").toLowerCase();
            String[] parts = base.split("[_\\-\\s]+");
            if (parts.length >= 1) {
                String nom = capitalize(parts[0]);
                salaireRepository.findByNomContainingIgnoreCaseOrPrenomContainingIgnoreCase(nom, nom)
                        .stream().findFirst().ifPresent(s -> {
                            s.setImagePath(relativePath);
                            salaireRepository.save(s);
                        });
            }
        } catch (Exception ignored) {}
    }

    private String capitalize(String s) {
        if (s == null || s.isEmpty()) return s;
        return Character.toUpperCase(s.charAt(0)) + s.substring(1).toLowerCase();
    }

    public List<ImportLog> getRecentLogs() {
        return importLogRepository.findTop20ByOrderByImportedAtDesc();
    }
}
