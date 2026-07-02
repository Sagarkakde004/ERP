package com.CaterPro.controller;

import com.CaterPro.dto.request.*;
import com.CaterPro.dto.response.InvoiceResponse;
import com.CaterPro.service.InvoiceService;
import com.CaterPro.util.PdfGenerationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/invoices")
@RequiredArgsConstructor
public class InvoiceController {

    private final InvoiceService       invoiceService;
    private final PdfGenerationService pdfService;

    @GetMapping
    public ResponseEntity<Page<InvoiceResponse>> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) Long eventId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(invoiceService.findAll(search, status, customerId, eventId, page, size));
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getStats() {
        return ResponseEntity.ok(invoiceService.getStats());
    }

    @GetMapping("/overdue")
    public ResponseEntity<List<InvoiceResponse>> getOverdue() {
        return ResponseEntity.ok(invoiceService.getOverdue());
    }

    @GetMapping("/{id}")
    public ResponseEntity<InvoiceResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(invoiceService.findById(id));
    }

    @PostMapping
    public ResponseEntity<InvoiceResponse> create(@Valid @RequestBody InvoiceRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(invoiceService.create(req));
    }

    @PutMapping("/{id}")
    public ResponseEntity<InvoiceResponse> update(@PathVariable Long id,
                                                  @Valid @RequestBody InvoiceRequest req) {
        return ResponseEntity.ok(invoiceService.update(id, req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        invoiceService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/mark-paid")
    public ResponseEntity<InvoiceResponse> markPaid(@PathVariable Long id,
                                                    @Valid @RequestBody MarkPaidRequest req) {
        return ResponseEntity.ok(
                invoiceService.markAsPaid(id, req.getMethod(), req.getReference(),
                        req.getNotes(), req.getDate()));
    }

    @PostMapping("/{id}/partial-payment")
    public ResponseEntity<InvoiceResponse> partialPayment(@PathVariable Long id,
                                                          @Valid @RequestBody PartialPaymentRequest req) {
        return ResponseEntity.ok(invoiceService.recordPartialPayment(id, req));
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long id) {
        InvoiceResponse inv = invoiceService.findById(id);
        byte[] pdf = pdfService.generateInvoicePdf(inv);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + inv.getInvNo() + ".pdf\"")
                .body(pdf);
    }
}