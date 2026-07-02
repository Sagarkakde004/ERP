package com.CaterPro.controller;
import com.CaterPro.dto.request.StaffRequest;
import com.CaterPro.dto.response.StaffResponse;
import com.CaterPro.service.StaffService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

        @RestController @RequestMapping("/api/staff") @RequiredArgsConstructor
public class StaffController {
    private final StaffService staffService;

    @GetMapping
    public ResponseEntity<Page<StaffResponse>> getAll(
            @RequestParam(required=false) String search,
            @RequestParam(required=false) String status,
            @RequestParam(required=false) String department,
            @RequestParam(defaultValue="0") int page,
            @RequestParam(defaultValue="10") int size) {
        return ResponseEntity.ok(staffService.findAll(search, status, department, page, size));
    }

    @GetMapping("/active")
    public ResponseEntity<List<StaffResponse>> getActive() {
        return ResponseEntity.ok(staffService.getActive());
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String,Object>> getStats() {
        return ResponseEntity.ok(staffService.getStats());
    }

    @GetMapping("/{id}")
    public ResponseEntity<StaffResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(staffService.findById(id));
    }

    @PostMapping
    public ResponseEntity<StaffResponse> create(@Valid @RequestBody StaffRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(staffService.create(req));
    }

    @PutMapping("/{id}")
    public ResponseEntity<StaffResponse> update(@PathVariable Long id,
                                                @Valid @RequestBody StaffRequest req) {
        return ResponseEntity.ok(staffService.update(id, req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        staffService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
