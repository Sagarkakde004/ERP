package com.CaterPro.controller;

import com.CaterPro.dto.request.QuotationRequest;
import com.CaterPro.dto.response.QuotationResponse;
import com.CaterPro.dto.response.QuotationSummaryResponse;
import com.CaterPro.service.QuotationService;
import com.CaterPro.util.PdfGenerationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/quotations")
@RequiredArgsConstructor
public class QuotationController {

    private final QuotationService    quotationService;
    private final PdfGenerationService pdfService;

    @GetMapping
    public ResponseEntity<Page<QuotationResponse>> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) Long eventId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(
                quotationService.findAll(search, status, customerId, eventId, page, size));
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getStats() {
        return ResponseEntity.ok(quotationService.getStats());
    }

    @GetMapping("/summary")
    public ResponseEntity<List<QuotationSummaryResponse>> getSummary(
            @RequestParam(required = false) Long eventId) {
        return ResponseEntity.ok(quotationService.getSummaryByEvent(eventId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<QuotationResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(quotationService.findById(id));
    }

    @PostMapping
    public ResponseEntity<QuotationResponse> create(@Valid @RequestBody QuotationRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(quotationService.create(req));
    }

    @PutMapping("/{id}")
    public ResponseEntity<QuotationResponse> update(@PathVariable Long id,
                                                    @Valid @RequestBody QuotationRequest req) {
        return ResponseEntity.ok(quotationService.update(id, req));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<QuotationResponse> updateStatus(@PathVariable Long id,
                                                          @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(quotationService.updateStatus(id, body.get("status")));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        quotationService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long id) {
        QuotationResponse q = quotationService.findById(id);
        byte[] pdf = pdfService.generateQuotationPdf(q);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + q.getQno() + ".pdf\"")
                .body(pdf);
    }
}