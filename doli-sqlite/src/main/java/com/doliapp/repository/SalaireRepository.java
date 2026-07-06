package com.doliapp.repository;

import com.doliapp.model.Salaire;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SalaireRepository extends JpaRepository<Salaire, Long> {

    List<Salaire> findByGenre(String genre);

    List<Salaire> findByNomContainingIgnoreCaseOrPrenomContainingIgnoreCase(String nom, String prenom);

    @Query("SELECT DISTINCT s.genre FROM Salaire s")
    List<String> findDistinctGenres();
}
