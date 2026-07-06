package com.doliapp.service;

import com.doliapp.model.Paiement;
import com.doliapp.model.Salaire;
import com.doliapp.model.SalaireDTO;
import com.doliapp.repository.PaiementRepository;
import com.doliapp.repository.SalaireRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class SalaireService {

    private final SalaireRepository salaireRepository;
    private final PaiementRepository paiementRepository;

    public List<SalaireDTO> findAll() {
        return salaireRepository.findAll()
                .stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public SalaireDTO findById(Long id) {
        Salaire s = salaireRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Salaire introuvable : " + id));
        return toDTO(s);
    }

    @Transactional
    public SalaireDTO create(SalaireDTO dto) {
        Salaire salaire = Salaire.builder()
                .nom(dto.getNom())
                .prenom(dto.getPrenom())
                .genre(dto.getGenre())
                .poste(dto.getPoste())
                .salaireBrut(dto.getSalaireBrut())
                .dateReglement(dto.getDateReglement())
                .imagePath(dto.getImagePath())
                .build();

        Salaire saved = salaireRepository.save(salaire);

        if (dto.getPaiements() != null) {
            for (SalaireDTO.PaiementDTO p : dto.getPaiements()) {
                if (p.getMontant() != null && p.getMontant() > 0) {
                    Paiement paiement = Paiement.builder()
                            .montant(p.getMontant())
                            .dateReglement(p.getDateReglement())
                            .salaire(saved)
                            .build();
                    paiementRepository.save(paiement);
                }
            }
        }

        return toDTO(salaireRepository.findById(saved.getId()).orElse(saved));
    }

    @Transactional
    public SalaireDTO update(Long id, SalaireDTO dto) {
        Salaire salaire = salaireRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Salaire introuvable : " + id));

        salaire.setNom(dto.getNom());
        salaire.setPrenom(dto.getPrenom());
        salaire.setGenre(dto.getGenre());
        salaire.setPoste(dto.getPoste());
        salaire.setSalaireBrut(dto.getSalaireBrut());
        salaire.setDateReglement(dto.getDateReglement());

        if (dto.getPaiements() != null) {
            paiementRepository.deleteBySalaireId(id);
            for (SalaireDTO.PaiementDTO p : dto.getPaiements()) {
                if (p.getMontant() != null && p.getMontant() > 0) {
                    Paiement paiement = Paiement.builder()
                            .montant(p.getMontant())
                            .dateReglement(p.getDateReglement())
                            .salaire(salaire)
                            .build();
                    paiementRepository.save(paiement);
                }
            }
        }

        return toDTO(salaireRepository.save(salaire));
    }

    @Transactional
    public void delete(Long id) {
        salaireRepository.deleteById(id);
    }

    // ---- Mapping DTO <-> Entity ----

    public SalaireDTO toDTO(Salaire s) {
        List<SalaireDTO.PaiementDTO> paiements = s.getPaiements() == null ? List.of() :
                s.getPaiements().stream().map(p -> SalaireDTO.PaiementDTO.builder()
                        .id(p.getId())
                        .montant(p.getMontant())
                        .dateReglement(p.getDateReglement())
                        .build()
                ).collect(Collectors.toList());

        return SalaireDTO.builder()
                .id(s.getId())
                .nom(s.getNom())
                .prenom(s.getPrenom())
                .genre(s.getGenre())
                .poste(s.getPoste())
                .salaireBrut(s.getSalaireBrut())
                .dateReglement(s.getDateReglement())
                .imagePath(s.getImagePath())
                .paiements(paiements)
                .build();
    }
}
