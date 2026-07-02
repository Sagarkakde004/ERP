package com.CaterPro.controller;

import com.CaterPro.dto.request.CustomizePackageRequest;
import com.CaterPro.dto.request.SavePackageRequest;
import com.CaterPro.dto.response.*;
import com.CaterPro.service.PackageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/packages")
@RequiredArgsConstructor
public class PackageController {

    private final PackageService packageService;

    @GetMapping("/defaults")
    public ResponseEntity<List<PackageResponse>> getAllDefaults() {
        return ResponseEntity.ok(packageService.getAllDefaults());
    }

    @GetMapping("/defaults/{id}")
    public ResponseEntity<PackageResponse> getDefaultById(@PathVariable Long id) {
        return ResponseEntity.ok(packageService.getDefaultById(id));
    }

    @GetMapping("/defaults/{id}/price")
    public ResponseEntity<PackageQuoteResponse> calcPrice(
            @PathVariable Long id,
            @RequestParam int guestCount) {
        return ResponseEntity.ok(packageService.calculatePrice(id, guestCount));
    }

    @GetMapping("/defaults/best")
    public ResponseEntity<PackageQuoteResponse> findBest(
            @RequestParam BigDecimal budget,
            @RequestParam int guestCount) {
        return ResponseEntity.ok(packageService.findBest(budget, guestCount));
    }

    @GetMapping("/saved")
    public ResponseEntity<List<SavedPackageResponse>> getSaved(
            @RequestParam(required = false) Long eventId,
            @RequestParam(required = false) Long customerId) {
        return ResponseEntity.ok(packageService.getSaved(eventId, customerId));
    }

    @GetMapping("/saved/{id}")
    public ResponseEntity<SavedPackageResponse> getSavedById(@PathVariable Long id) {
        return ResponseEntity.ok(packageService.getSavedById(id));
    }

    @PostMapping("/saved")
    public ResponseEntity<SavedPackageResponse> quickSave(@Valid @RequestBody SavePackageRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(packageService.quickSave(req));
    }

    @PostMapping("/saved/customize")
    public ResponseEntity<SavedPackageResponse> saveCustomized(@Valid @RequestBody CustomizePackageRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(packageService.saveCustomized(req));
    }

    @DeleteMapping("/saved/{id}")
    public ResponseEntity<Void> deleteSaved(@PathVariable Long id) {
        packageService.deleteSaved(id);
        return ResponseEntity.noContent().build();
    }
}