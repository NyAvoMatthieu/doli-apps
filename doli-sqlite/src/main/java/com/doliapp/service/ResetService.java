package com.doliapp.service;

import com.doliapp.repository.ImportLogRepository;
import com.doliapp.repository.JourFerieRepository;
import com.doliapp.repository.PaiementRepository;
import com.doliapp.repository.SalaireRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class ResetService {

    private final PaiementRepository paiementRepository;
    private final SalaireRepository salaireRepository;
    private final ImportLogRepository importLogRepository;
    private final JourFerieRepository jourFerieRepository;

    @Value("${app.images.upload-dir}")
    private String uploadDir;

    /**
     * Supprime toutes les données : paiements, salaires, logs d'import, images.
     */
    @Transactional
    public Map<String, Object> resetAll() {
        long paiements = paiementRepository.count();
        long salaires = salaireRepository.count();
        long logs = importLogRepository.count();
        long joursFeries = jourFerieRepository.count();

        paiementRepository.deleteAll();
        salaireRepository.deleteAll();
        importLogRepository.deleteAll();
        jourFerieRepository.deleteAll();

        int imagesDeleted = deleteImages();

        log.info("Reset effectué : {} paiement(s), {} salaire(s),{} jour(s) ferie(s), {} log(s), {} image(s) supprimés",
                paiements, salaires , joursFeries, logs, imagesDeleted);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("salairesDeleted", salaires);
        result.put("paiementsDeleted", paiements);
        result.put("logsDeleted", logs);
        result.put("imagesDeleted", imagesDeleted);
        result.put("joursFeriesDeleted", joursFeries);
        result.put("status", "SUCCESS");
        result.put("message", "Base de données réinitialisée avec succès.");
        return result;
    }

    private int deleteImages() {
        Path dir = Paths.get(uploadDir);
        if (!Files.exists(dir)) return 0;

        int[] count = {0};
        try {
            Files.walkFileTree(dir, new SimpleFileVisitor<>() {
                @Override
                public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) throws IOException {
                    Files.delete(file);
                    count[0]++;
                    return FileVisitResult.CONTINUE;
                }
                @Override
                public FileVisitResult postVisitDirectory(Path subDir, IOException exc) throws IOException {
                    if (!subDir.equals(dir)) Files.delete(subDir);
                    return FileVisitResult.CONTINUE;
                }
            });
        } catch (IOException e) {
            log.warn("Erreur lors de la suppression des images : {}", e.getMessage());
        }
        return count[0];
    }
}
