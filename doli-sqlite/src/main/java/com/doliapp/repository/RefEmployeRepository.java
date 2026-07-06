package com.doliapp.repository;

import com.doliapp.model.RefEmploye;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface RefEmployeRepository extends JpaRepository<RefEmploye, Long> {
    Optional<RefEmploye> findByDolibarrId(String dolibarrId);
}