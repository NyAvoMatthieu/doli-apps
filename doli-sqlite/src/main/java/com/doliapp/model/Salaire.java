package com.doliapp.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "salaires")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Salaire {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Le nom est obligatoire")
    @Column(nullable = false)
    private String nom;

    @NotBlank(message = "Le prénom est obligatoire")
    @Column(nullable = false)
    private String prenom;

    @NotBlank(message = "Le genre est obligatoire")
    @Column(nullable = false)
    private String genre;

    @NotBlank(message = "Le poste est obligatoire")
    @Column(nullable = false)
    private String poste;

    @NotNull(message = "Le salaire brut est obligatoire")
    @Positive(message = "Le salaire brut doit être positif")
    @Column(name = "salaire_brut", nullable = false)
    private Double salaireBrut;

    @Column(name = "date_reglement")
    private LocalDate dateReglement;

    @Column(name = "image_path")
    private String imagePath;

    @OneToMany(mappedBy = "salaire", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<Paiement> paiements = new ArrayList<>();
}
