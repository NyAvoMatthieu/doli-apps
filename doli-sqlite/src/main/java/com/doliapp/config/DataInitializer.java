package com.doliapp.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.nio.file.Files;
import java.nio.file.Paths;

@Component
@Slf4j
public class DataInitializer implements CommandLineRunner {

    @Value("${app.images.upload-dir}")
    private String uploadDir;

    @Override
    public void run(String... args) throws Exception {
        // Crée le dossier data/images s'il n'existe pas
        var dir = Paths.get(uploadDir);
        if (!Files.exists(dir)) {
            Files.createDirectories(dir);
            log.info("Dossier images créé : {}", dir.toAbsolutePath());
        }
        log.info("Doli SQLite API démarrée — port 8080");
        log.info("Images stockées dans : {}", dir.toAbsolutePath());
    }
}
