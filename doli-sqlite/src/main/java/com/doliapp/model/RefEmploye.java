package com.doliapp.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "ref_employe")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class RefEmploye {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "dolibarr_id", nullable = false, unique = true)
    private String dolibarrId;

    @Column(name = "ref_csv", nullable = false)
    private String refCsv;
}