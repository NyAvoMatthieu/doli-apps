package com.doliapp.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "jours_feries")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JourFerie {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String label;

    @Column(nullable = false)
    private String date; // format ISO : "yyyy-MM-dd"

    @Column(nullable = false)
    private Boolean recurrent; // true = se répète chaque année
}
