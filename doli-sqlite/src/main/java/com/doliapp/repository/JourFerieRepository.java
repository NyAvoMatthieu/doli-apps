package com.doliapp.repository;

import com.doliapp.model.JourFerie;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface JourFerieRepository extends JpaRepository<JourFerie, Long> {
    List<JourFerie> findAllByOrderByDateAsc();
}
