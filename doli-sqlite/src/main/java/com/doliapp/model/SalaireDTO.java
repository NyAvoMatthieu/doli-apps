package com.doliapp.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

/**
 * DTO utilisé pour la création et la réponse JSON des salaires.
 * Évite d'exposer directement l'entité JPA.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SalaireDTO {

    private Long id;
    private String nom;
    private String prenom;
    private String genre;
    private String poste;
    private Double salaireBrut;
    private LocalDate dateReglement;
    private String imagePath;
    private List<PaiementDTO> paiements;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PaiementDTO {
        private Long id;
        private Double montant;
        private LocalDate dateReglement;
    }
}
