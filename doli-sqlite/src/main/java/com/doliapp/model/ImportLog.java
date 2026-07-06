package com.doliapp.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "import_logs")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ImportLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String type; // "CSV" | "ZIP"

    @Column(name = "file_name")
    private String fileName;

    @Column(name = "rows_imported")
    private Integer rowsImported;

    @Column(nullable = false)
    private String status; // "SUCCESS" | "ERROR"

    @Column(columnDefinition = "TEXT")
    private String message;

    @Column(name = "imported_at", nullable = false)
    private LocalDateTime importedAt;
}
