package com.doliapp.controller;

import com.doliapp.model.JourFerie;
import com.doliapp.repository.JourFerieRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/jours-feries")
@RequiredArgsConstructor
public class JourFerieController {

    private final JourFerieRepository repository;

    /** GET /jours-feries */
    @GetMapping
    public ResponseEntity<List<JourFerie>> getAll() {
        return ResponseEntity.ok(repository.findAllByOrderByDateAsc());
    }

    /** GET /jours-feries/{id} */
    @GetMapping("/{id}")
    public ResponseEntity<JourFerie> getById(@PathVariable Long id) {
        return repository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /** POST /jours-feries */
    @PostMapping
    public ResponseEntity<JourFerie> create(@RequestBody JourFerie jourFerie) {
        JourFerie saved = repository.save(jourFerie);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    /** PUT /jours-feries/{id} */
    @PutMapping("/{id}")
    public ResponseEntity<JourFerie> update(@PathVariable Long id, @RequestBody JourFerie updated) {
        return repository.findById(id).map(existing -> {
            existing.setLabel(updated.getLabel());
            existing.setDate(updated.getDate());
            existing.setRecurrent(updated.getRecurrent());
            return ResponseEntity.ok(repository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    /** DELETE /jours-feries/{id} */
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        repository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Jour férié supprimé."));
    }
}
