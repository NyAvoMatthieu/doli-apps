package com.doliapp.controller;

import com.doliapp.model.SalaireDTO;
import com.doliapp.service.SalaireService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/salaires")
@RequiredArgsConstructor
public class SalaireController {

    private final SalaireService salaireService;

    /** GET /salaires → liste de tous les salaires */
    @GetMapping
    public ResponseEntity<List<SalaireDTO>> getAll() {
        return ResponseEntity.ok(salaireService.findAll());
    }

    /** GET /salaires/{id} → un salaire */
    @GetMapping("/{id}")
    public ResponseEntity<SalaireDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(salaireService.findById(id));
    }

    /** POST /salaires → créer un salaire (avec paiements) */
    @PostMapping
    public ResponseEntity<SalaireDTO> create(@RequestBody SalaireDTO dto) {
        SalaireDTO created = salaireService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /** PUT /salaires/{id} → mettre à jour */
    @PutMapping("/{id}")
    public ResponseEntity<SalaireDTO> update(@PathVariable Long id, @RequestBody SalaireDTO dto) {
        return ResponseEntity.ok(salaireService.update(id, dto));
    }

    /** DELETE /salaires/{id} → supprimer un salaire */
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        salaireService.delete(id);
        return ResponseEntity.ok(Map.of("message", "Salaire supprimé."));
    }
}
