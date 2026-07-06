package com.doliapp.controller;

import com.doliapp.service.ResetService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/reset")
@RequiredArgsConstructor
public class ResetController {

    private final ResetService resetService;

    /**
     * DELETE /reset → supprime toutes les données (salaires, paiements, logs, images)
     */
    @DeleteMapping
    public ResponseEntity<Map<String, Object>> resetAll() {
        Map<String, Object> result = resetService.resetAll();
        return ResponseEntity.ok(result);
    }
}
