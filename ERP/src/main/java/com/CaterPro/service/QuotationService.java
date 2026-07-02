package com.CaterPro.service;

import com.CaterPro.dto.request.QuotationItemRequest;
import com.CaterPro.dto.request.QuotationRequest;
import com.CaterPro.dto.response.*;
import com.CaterPro.entity.*;
import com.CaterPro.enums.QuotationStatus;
import com.CaterPro.repository.*;
import com.CaterPro.util.FinanceCalculationService;
import com.CaterPro.util.NumberSequenceService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class QuotationService {

    private final QuotationRepository    quotationRepository;
    private final CustomerRepository     customerRepository;
    private final EventRepository        eventRepository;
    private final NumberSequenceService  numberSequenceService;
    private final FinanceCalculationService financeCalc;
    private final EventService           eventService;

    // ── READ ──────────────────────────────────────────────────────────────

    public Page<QuotationResponse> findAll(String search, String status, Long customerId,
                                           Long eventId, int page, int size) {
        QuotationStatus qs = parseStatus(status);
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return quotationRepository
                .findAllWithFilters(blank(search), qs, customerId, eventId, pageable)
                .map(this::toResponse);
    }

    public QuotationResponse findById(Long id) {
        return toResponse(getOrThrow(id));
    }

    public List<QuotationSummaryResponse> getSummaryByEvent(Long eventId) {
        return quotationRepository.findByEvent_Id(eventId).stream()
                .map(q -> QuotationSummaryResponse.builder()
                        .id(q.getId()).qno(q.getQno())
                        .customerName(q.getCustomer().getName())
                        .eventName(q.getEvent().getName())
                        .grandTotal(q.getGrandTotal())
                        .status(q.getStatus().name())
                        .date(q.getDate())
                        .build())
                .toList();
    }

    public Map<String, Object> getStats() {
        return Map.of(
                "total",    quotationRepository.count(),
                "draft",    quotationRepository.countByStatus(QuotationStatus.draft),
                "sent",     quotationRepository.countByStatus(QuotationStatus.sent),
                "approved", quotationRepository.countByStatus(QuotationStatus.approved),
                "rejected", quotationRepository.countByStatus(QuotationStatus.rejected)
        );
    }

    // ── WRITE ─────────────────────────────────────────────────────────────

    @Transactional
    public QuotationResponse create(QuotationRequest req) {
        Customer customer = customerRepository.findById(req.getCustomerId())
                .orElseThrow(() -> new EntityNotFoundException("Customer not found: " + req.getCustomerId()));
        Event event = eventRepository.findById(req.getEventId())
                .orElseThrow(() -> new EntityNotFoundException("Event not found: " + req.getEventId()));

        Quotation q = Quotation.builder()
                .qno(numberSequenceService.nextQuotationNumber())
                .customer(customer)
                .event(event)
                .date(req.getDate())
                .validTill(req.getValidTill())
                .status(parseStatus(req.getStatus()) != null
                        ? parseStatus(req.getStatus()) : QuotationStatus.draft)
                .discount(req.getDiscount() != null ? req.getDiscount() : BigDecimal.ZERO)
                .notes(req.getNotes())
                .build();

        List<QuotationItem> items = buildItems(req.getItems(), q);
        q.setItems(items);
        calculateAndSetTotals(q);

        Quotation saved = quotationRepository.save(q);
        handleStatusSideEffects(saved, QuotationStatus.draft);
        return toResponse(saved);
    }

    @Transactional
    public QuotationResponse update(Long id, QuotationRequest req) {
        Quotation q = getOrThrow(id);
        QuotationStatus prevStatus = q.getStatus();

        Customer customer = customerRepository.findById(req.getCustomerId())
                .orElseThrow(() -> new EntityNotFoundException("Customer not found"));
        Event event = eventRepository.findById(req.getEventId())
                .orElseThrow(() -> new EntityNotFoundException("Event not found"));

        q.setCustomer(customer);
        q.setEvent(event);
        q.setDate(req.getDate());
        q.setValidTill(req.getValidTill());
        q.setDiscount(req.getDiscount() != null ? req.getDiscount() : BigDecimal.ZERO);
        q.setNotes(req.getNotes());

        if (req.getStatus() != null) {
            q.setStatus(parseStatus(req.getStatus()));
        }

        // Replace items
        q.getItems().clear();
        q.getItems().addAll(buildItems(req.getItems(), q));
        calculateAndSetTotals(q);

        Quotation saved = quotationRepository.save(q);
        handleStatusSideEffects(saved, prevStatus);
        return toResponse(saved);
    }

    @Transactional
    public QuotationResponse updateStatus(Long id, String newStatusStr) {
        Quotation q = getOrThrow(id);
        QuotationStatus prevStatus = q.getStatus();
        QuotationStatus newStatus  = parseStatus(newStatusStr);
        if (newStatus == null) throw new IllegalArgumentException("Invalid status: " + newStatusStr);

        q.setStatus(newStatus);
        Quotation saved = quotationRepository.save(q);
        handleStatusSideEffects(saved, prevStatus);
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        Quotation q = getOrThrow(id);
        if (q.getStatus() == QuotationStatus.approved) {
            throw new IllegalStateException("Cannot delete an approved quotation. Reject it first.");
        }
        quotationRepository.delete(q);
    }

    // ── SIDE EFFECTS ──────────────────────────────────────────────────────

    private void handleStatusSideEffects(Quotation q, QuotationStatus prevStatus) {
        if (q.getStatus() == QuotationStatus.approved && prevStatus != QuotationStatus.approved) {
            // Approved → confirm event, set budget = quotation grand total
            eventService.updateStatusFromQuotation(
                    q.getEvent().getId(), q.getGrandTotal(), q.getId());
        } else if (prevStatus == QuotationStatus.approved && q.getStatus() != QuotationStatus.approved) {
            // Was approved, now un-approved → revert event to pending
            Event event = eventRepository.findById(q.getEvent().getId()).orElse(null);
            if (event != null) {
                event.setStatus(com.CaterPro.enums.EventStatus.pending);
                event.setQuotationId(null);
                eventRepository.save(event);
            }
        }
    }

    // ── HELPERS ───────────────────────────────────────────────────────────

    private List<QuotationItem> buildItems(List<QuotationItemRequest> reqs, Quotation q) {
        List<QuotationItem> items = new ArrayList<>();
        if (reqs == null) return items;
        int order = 0;
        for (QuotationItemRequest r : reqs) {
            BigDecimal qty  = r.getQuantity()   != null ? r.getQuantity()   : BigDecimal.ONE;
            BigDecimal rate = r.getRate()        != null ? r.getRate()       : BigDecimal.ZERO;
            BigDecimal tax  = r.getTaxPercent()  != null ? r.getTaxPercent() : BigDecimal.ZERO;
            items.add(QuotationItem.builder()
                    .quotation(q)
                    .description(r.getDescription())
                    .quantity(qty).unit(r.getUnit()).rate(rate).taxPercent(tax)
                    .amount(qty.multiply(rate))
                    .sortOrder(r.getSortOrder() != null ? r.getSortOrder() : order)
                    .isPkg(Boolean.TRUE.equals(r.getIsPkg()))
                    .pkgId(r.getPkgId()).pkgName(r.getPkgName())
                    .build());
            order++;
        }
        return items;
    }

    private void calculateAndSetTotals(Quotation q) {
        List<FinanceCalculationService.LineItemInput> inputs = q.getItems().stream()
                .map(i -> new FinanceCalculationService.LineItemInput(
                        i.getQuantity(), i.getRate(), i.getTaxPercent()))
                .toList();
        var totals = financeCalc.calculate(inputs, q.getDiscount());
        q.setSubtotal(totals.subtotal());
        q.setDiscountAmount(totals.discountAmount());
        q.setTaxAmount(totals.taxAmount());
        q.setGrandTotal(totals.grandTotal());
    }

    private Quotation getOrThrow(Long id) {
        return quotationRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Quotation not found: " + id));
    }

    private QuotationStatus parseStatus(String s) {
        if (s == null || s.isBlank()) return null;
        try { return QuotationStatus.valueOf(s); } catch (Exception e) { return null; }
    }

    private String blank(String s) { return (s == null || s.isBlank()) ? null : s; }

    public QuotationResponse toResponse(Quotation q) {
        return QuotationResponse.builder()
                .id(q.getId()).qno(q.getQno())
                .customerId(q.getCustomer().getId())
                .customerName(q.getCustomer().getName())
                .customerPhone(q.getCustomer().getPhone())
                .customerAddress(q.getCustomer().getAddress())
                .eventId(q.getEvent().getId())
                .eventName(q.getEvent().getName())
                .date(q.getDate()).validTill(q.getValidTill())
                .status(q.getStatus().name())
                .discount(q.getDiscount())
                .subtotal(q.getSubtotal())
                .discountAmount(q.getDiscountAmount())
                .taxAmount(q.getTaxAmount())
                .grandTotal(q.getGrandTotal())
                .notes(q.getNotes())
                .items(q.getItems().stream().map(i -> QuotationItemResponse.builder()
                        .id(i.getId()).description(i.getDescription())
                        .quantity(i.getQuantity()).unit(i.getUnit()).rate(i.getRate())
                        .taxPercent(i.getTaxPercent()).amount(i.getAmount())
                        .sortOrder(i.getSortOrder()).isPkg(i.getIsPkg())
                        .pkgId(i.getPkgId()).pkgName(i.getPkgName())
                        .build()).toList())
                .createdAt(q.getCreatedAt()).updatedAt(q.getUpdatedAt())
                .build();
    }
}