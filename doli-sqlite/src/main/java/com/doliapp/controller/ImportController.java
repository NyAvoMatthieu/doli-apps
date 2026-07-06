package com.doliapp.controller;

import com.doliapp.model.ImportLog;
import com.doliapp.service.ImportService;
import com.doliapp.model.RefEmploye;
import com.doliapp.repository.RefEmployeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.*;
import org.springframework.beans.factory.annotation.Value;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/import")
@RequiredArgsConstructor
public class ImportController {

    private final ImportService importService;
    // @Autowired
    private final RefEmployeRepository refEmployeRepository;
    @Value("${app.images.upload-dir}")
    private String uploadDir;

    /**
     * POST /import/csv
     * Body: multipart/form-data avec file1 et file2
     */
    @PostMapping("/csv")
    public ResponseEntity<Map<String, Object>> importCSV(
            @RequestParam("file1") MultipartFile file1,
            @RequestParam("file2") MultipartFile file2) {
        Map<String, Object> result = importService.importCSV(file1, file2);
        return ResponseEntity.ok(result);
    }

    /**
     * POST /import/zip
     * Body: multipart/form-data avec file
     */
    @PostMapping("/zip")
    public ResponseEntity<Map<String, Object>> importZIP(
            @RequestParam("file") MultipartFile file) {
        Map<String, Object> result = importService.importZIP(file);
        return ResponseEntity.ok(result);
    }

    /**
     * GET /import/logs → 20 derniers imports
     */
    @GetMapping("/logs")
    public ResponseEntity<List<ImportLog>> getLogs() {
        return ResponseEntity.ok(importService.getRecentLogs());
    }

    @PostMapping("/photo")
    public ResponseEntity<?> uploadPhoto(
            @RequestParam("file") MultipartFile file,
            @RequestParam("refEmploye") String refEmploye,
            @RequestParam("dolibarrId") String dolibarrId) throws IOException {

        Path dir = Paths.get(uploadDir);
        Files.createDirectories(dir);
        Path dest = dir.resolve(file.getOriginalFilename());
        Files.copy(file.getInputStream(), dest, StandardCopyOption.REPLACE_EXISTING);

        // Sauvegarder le mapping dolibarrId → refCsv
        RefEmploye ref = RefEmploye.builder()
                .dolibarrId(dolibarrId)
                .refCsv(refEmploye)
                .build();
        refEmployeRepository.save(ref);

        return ResponseEntity.ok(Map.of("filename", file.getOriginalFilename()));
    }

    @GetMapping("/photo/{dolibarrId}")
    public ResponseEntity<?> getPhoto(@PathVariable String dolibarrId) {
        return refEmployeRepository.findByDolibarrId(dolibarrId)
                .map(ref -> {
                    // Retrouver le fichier depuis refCsv
                    // Les fichiers sont stockés sous "1.png", "2.png" etc.
                    String[] exts = {"png", "jpg", "jpeg"};
                    for (String ext : exts) {
                        Path file = Paths.get(uploadDir).resolve(ref.getRefCsv() + "." + ext);
                        if (Files.exists(file)) {
                            return ResponseEntity.ok((Object) Map.of(
                                "filename", ref.getRefCsv() + "." + ext
                            ));
                        }
                    }
                    return ResponseEntity.notFound().build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
