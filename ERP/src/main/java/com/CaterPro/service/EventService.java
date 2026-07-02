package com.CaterPro.service;

import com.CaterPro.dto.request.EventRequest;
import com.CaterPro.dto.response.EventResponse;
import com.CaterPro.dto.response.EventSummaryResponse;
import com.CaterPro.entity.Customer;
import com.CaterPro.entity.Event;
import com.CaterPro.enums.EventStatus;
import com.CaterPro.enums.EventType;
import com.CaterPro.repository.CustomerRepository;
import com.CaterPro.repository.EventRepository;
import com.CaterPro.repository.InvoiceRepository;
import com.CaterPro.repository.PaymentRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class EventService {

    private final EventRepository        eventRepository;
    private final CustomerRepository     customerRepository;
    private final InvoiceRepository      invoiceRepository;
    private final PaymentRepository      paymentRepository;

    // ── READ ──────────────────────────────────────────────────────────────
    @Transactional(readOnly = true)
    public Page<EventResponse> findAll(String search,
                                       String status,
                                       Long customerId,
                                       int page,
                                       int size) {

        Pageable pageable = PageRequest.of(page, size);

        return eventRepository.findAllWithFilters(
                blank(search),
                blank(status),
                customerId,
                pageable
        ).map(this::toResponse);
    }

    public List<EventSummaryResponse> getSummary(Long customerId) {
        List<Event> list = customerId != null
                ? eventRepository.findByCustomer_IdOrderByDateDesc(customerId)
                : eventRepository.findAll(Sort.by(Sort.Direction.DESC, "date"));
        return list.stream().map(this::toSummary).toList();
    }

    public List<EventResponse> getUpcoming(int limit) {
        return eventRepository
                .findByStatusAndDateGreaterThanEqualOrderByDateAsc(EventStatus.confirmed, LocalDate.now())
                .stream().limit(limit).map(this::toResponse).toList();
    }

    public EventResponse findById(Long id) {
        return toResponse(getOrThrow(id));
    }

    public Map<String, Object> getStats() {
        return Map.of(
                "total",     eventRepository.count(),
                "pending",   eventRepository.countByStatus(EventStatus.pending),
                "confirmed", eventRepository.countByStatus(EventStatus.confirmed),
                "completed", eventRepository.countByStatus(EventStatus.completed),
                "cancelled", eventRepository.countByStatus(EventStatus.cancelled)
        );
    }

    // ── WRITE ─────────────────────────────────────────────────────────────

    @Transactional
    public EventResponse create(EventRequest req) {
        Customer customer = customerRepository.findById(req.getCustomerId())
                .orElseThrow(() -> new EntityNotFoundException("Customer not found: " + req.getCustomerId()));

        Event event = Event.builder()
                .name(req.getName())
                .customer(customer)
                .type(parseType(req.getType()))
                .date(req.getDate())
                .venue(req.getVenue())
                .guestCount(req.getGuestCount() != null ? req.getGuestCount() : 0)
                .budget(req.getBudget() != null ? req.getBudget() : BigDecimal.ZERO)
                .status(parseStatus(req.getStatus()) != null ? parseStatus(req.getStatus()) : EventStatus.pending)
                .notes(req.getNotes())
                .paid(BigDecimal.ZERO)
                .balance(req.getBudget() != null ? req.getBudget() : BigDecimal.ZERO)
                .build();

        Event saved = eventRepository.save(event);

        // Increment customer event count
        customer.setTotalEvents(customer.getTotalEvents() + 1);
        customerRepository.save(customer);

        return toResponse(saved);
    }

    @Transactional
    public EventResponse update(Long id, EventRequest req) {
        Event event = getOrThrow(id);
        Customer customer = customerRepository.findById(req.getCustomerId())
                .orElseThrow(() -> new EntityNotFoundException("Customer not found: " + req.getCustomerId()));

        event.setName(req.getName());
        event.setCustomer(customer);
        event.setType(parseType(req.getType()));
        event.setDate(req.getDate());
        event.setVenue(req.getVenue());
        event.setGuestCount(req.getGuestCount() != null ? req.getGuestCount() : 0);
        if (req.getBudget() != null) event.setBudget(req.getBudget());
        if (req.getStatus() != null) event.setStatus(parseStatus(req.getStatus()));
        event.setNotes(req.getNotes());

        return toResponse(eventRepository.save(event));
    }

    @Transactional
    public void delete(Long id) {
        Event event = getOrThrow(id);
        long invoiceCount = invoiceRepository.findByEvent_Id(id).size();
        if (invoiceCount > 0) {
            throw new IllegalStateException(
                    "Cannot delete event with " + invoiceCount + " linked invoice(s). Delete invoices first.");
        }
        // Decrement customer total events
        Customer cust = event.getCustomer();
        cust.setTotalEvents(Math.max(0, cust.getTotalEvents() - 1));
        customerRepository.save(cust);
        eventRepository.delete(event);
    }

    // ── FINANCE SYNC ──────────────────────────────────────────────────────

    /**
     * Called after any payment is created/deleted.
     * Recomputes event.pai_d from all Payment records linked to this event's invoices.
     * event.balance = max(0, budget - paid)
     */
    @Transactional
    public void syncEventFinancials(Long eventId) {
        Event event = getOrThrow(eventId);

        // Sum all payments across all invoices for this event
        BigDecimal totalPaid = invoiceRepository.findByEvent_Id(eventId).stream()
                .map(inv -> paymentRepository.sumByInvoiceId(inv.getId()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        event.setPaid(totalPaid);
        event.setBalance(event.getBudget().subtract(totalPaid).max(BigDecimal.ZERO));
        eventRepository.save(event);
    }

    /**
     * Called when a quotation is approved.
     * Sets event status → confirmed, budget = quotation grand total, recalcs balance.
     */
    @Transactional
    public void updateStatusFromQuotation(Long eventId, BigDecimal quotationGrandTotal, Long quotationId) {
        Event event = getOrThrow(eventId);
        event.setStatus(EventStatus.confirmed);
        event.setBudget(quotationGrandTotal);
        event.setBalance(quotationGrandTotal.subtract(event.getPaid()).max(BigDecimal.ZERO));
        event.setQuotationId(quotationId);
        eventRepository.save(event);
    }

    // ── HELPERS ───────────────────────────────────────────────────────────

    public Event getOrThrow(Long id) {
        return eventRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Event not found with id: " + id));
    }

    public EventResponse toResponse(Event e) {
        return EventResponse.builder()
                .id(e.getId())
                .name(e.getName())
                .customerId(e.getCustomer().getId())
                .customerName(e.getCustomer().getName())
                .customerPhone(e.getCustomer().getPhone())
                .type(e.getType().name())
                .date(e.getDate())
                .venue(e.getVenue())
                .guestCount(e.getGuestCount())
                .status(e.getStatus().name())
                .budget(e.getBudget())
                .paid(e.getPaid())
                .balance(e.getBalance())
                .quotationId(e.getQuotationId())
                .notes(e.getNotes())
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }

    private EventSummaryResponse toSummary(Event e) {
        return EventSummaryResponse.builder()
                .id(e.getId())
                .name(e.getName())
                .date(e.getDate())
                .guestCount(e.getGuestCount())
                .status(e.getStatus().name())
                .customerName(e.getCustomer().getName())
                .customerId(e.getCustomer().getId())
                .quotationId(e.getQuotationId())
                .build();
    }

    private EventStatus parseStatus(String s) {
        if (s == null || s.isBlank()) return null;
        try { return EventStatus.valueOf(s); } catch (Exception e) { return null; }
    }

    private EventType parseType(String s) {
        if (s == null || s.isBlank()) return EventType.Wedding;
        try { return EventType.valueOf(s); } catch (Exception e) { return EventType.Wedding; }
    }

    private String blank(String s) {
        return (s == null || s.isBlank()) ? null : s;
    }
}