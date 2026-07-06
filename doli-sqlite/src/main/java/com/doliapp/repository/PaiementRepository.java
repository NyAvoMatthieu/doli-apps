package com.doliapp.repository;

import com.doliapp.model.Paiement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PaiementRepository extends JpaRepository<Paiement, Long> {
    List<Paiement> findBySalaireId(Long salaireId);
    void deleteBySalaireId(Long salaireId);
}
