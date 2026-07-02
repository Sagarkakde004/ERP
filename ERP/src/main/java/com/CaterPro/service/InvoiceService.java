package com.CaterPro.service;

import com.CaterPro.dto.request.*;
import com.CaterPro.dto.response.*;
import com.CaterPro.entity.*;
import com.CaterPro.enums.InvoiceStatus;
import com.CaterPro.repository.*;
import com.CaterPro.util.FinanceCalculationService;
import com.CaterPro.util.NumberSequenceService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class InvoiceService {

    private final InvoiceRepository      invoiceRepository;
    private final CustomerRepository     customerRepository;
    private final EventRepository        eventRepository;
    private final QuotationRepository    quotationRepository;
    private final PaymentRepository      paymentRepository;
    private final AccountRepository      accountRepository;
    private final NumberSequenceService  numberSequenceService;
    private final FinanceCalculationService financeCalc;
    private final EventService           eventService;

    // ── READ ──────────────────────────────────────────────────────────────

    public Page<InvoiceResponse> findAll(String search, String status, Long customerId,
                                         Long eventId, int page, int size) {
        InvoiceStatus is = parseStatus(status);
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return invoiceRepository
                .findAllWithFilters(blank(search), is, customerId, eventId, pageable)
                .map(this::toResponse);
    }

    public InvoiceResponse findById(Long id) {
        return toResponse(getOrThrow(id));
    }

    public List<InvoiceResponse> getOverdue() {
        return invoiceRepository
                .findByDueDateBeforeAndStatusNot(LocalDate.now(), InvoiceStatus.paid)
                .stream().map(this::toResponse).toList();
    }

    public Map<String, Object> getStats() {
        BigDecimal totalInvoiced  = invoiceRepository.sumGrandTotal();
        BigDecimal totalPaidInv   = invoiceRepository.sumPaidTotal();
        long       unpaidCount    = invoiceRepository.countByStatus(InvoiceStatus.unpaid);
        long       partialCount   = invoiceRepository.countByStatus(InvoiceStatus.partial);
        long       paidCount      = invoiceRepository.countByStatus(InvoiceStatus.paid);
        long       overdueCount   = invoiceRepository
                .findByDueDateBeforeAndStatusNot(LocalDate.now(), InvoiceStatus.paid).size();
        BigDecimal pendingDues    = calcPendingDues();

        Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("totalInvoiced",  totalInvoiced);
        result.put("totalCollected", totalPaidInv);
        result.put("partialCount",   partialCount);
        result.put("unpaidCount",    unpaidCount);
        result.put("paidCount",      paidCount);
        result.put("pendingDues",    pendingDues);
        result.put("overdueCount",   overdueCount);
        return result;
    }

    // ── WRITE ─────────────────────────────────────────────────────────────

    @Transactional
    public InvoiceResponse create(InvoiceRequest req) {
        Customer customer = customerRepository.findById(req.getCustomerId())
                .orElseThrow(() -> new EntityNotFoundException("Customer not found: " + req.getCustomerId()));
        Event event = eventRepository.findById(req.getEventId())
                .orElseThrow(() -> new EntityNotFoundException("Event not found: " + req.getEventId()));

        Invoice inv = Invoice.builder()
                .invNo(numberSequenceService.nextInvoiceNumber())
                .customer(customer)
                .event(event)
                .quotationId(req.getQuotationId())
                .date(req.getDate() != null ? req.getDate() : LocalDate.now())
                .dueDate(req.getDueDate())
                .status(InvoiceStatus.unpaid)
                .discount(req.getDiscount() != null ? req.getDiscount() : BigDecimal.ZERO)
                .notes(req.getNotes())
                .paidAmount(BigDecimal.ZERO)
                .build();

        // Auto-load items from linked quotation if items list is empty
        List<InvoiceItemRequest> itemReqs = req.getItems();
        if ((itemReqs == null || itemReqs.isEmpty()) && req.getQuotationId() != null) {
            itemReqs = quotationRepository.findById(req.getQuotationId())
                    .map(q -> q.getItems().stream().map(qi -> {
                        InvoiceItemRequest ir = new InvoiceItemRequest();
                        ir.setDescription(qi.getDescription());
                        ir.setQuantity(qi.getQuantity());
                        ir.setUnit(qi.getUnit());
                        ir.setRate(qi.getRate());
                        ir.setTaxPercent(qi.getTaxPercent());
                        ir.setSortOrder(qi.getSortOrder());
                        return ir;
                    }).toList())
                    .orElse(new ArrayList<>());
        }

        inv.setItems(buildItems(itemReqs, inv));
        calculateAndSetTotals(inv);

        Invoice saved = invoiceRepository.save(inv);

        // Mark paid immediately if requested
        if (Boolean.TRUE.equals(req.getMarkPaidNow())) {
            markAsPaid(saved.getId(),
                    req.getPaymentMethod() != null ? req.getPaymentMethod() : "Cash",
                    req.getPaymentReference(),
                    req.getPaymentNotes(),
                    req.getPaymentDate() != null ? req.getPaymentDate() : LocalDate.now());
            return toResponse(getOrThrow(saved.getId()));
        }

        eventService.syncEventFinancials(event.getId());
        return toResponse(saved);
    }

    @Transactional
    public InvoiceResponse update(Long id, InvoiceRequest req) {
        Invoice inv = getOrThrow(id);
        if (inv.getStatus() == InvoiceStatus.paid) {
            throw new IllegalStateException("Cannot edit a fully paid invoice. Use Mark Paid flow.");
        }

        Customer customer = customerRepository.findById(req.getCustomerId())
                .orElseThrow(() -> new EntityNotFoundException("Customer not found"));
        Event event = eventRepository.findById(req.getEventId())
                .orElseThrow(() -> new EntityNotFoundException("Event not found"));

        inv.setCustomer(customer);
        inv.setEvent(event);
        inv.setDate(req.getDate());
        inv.setDueDate(req.getDueDate());
        inv.setDiscount(req.getDiscount() != null ? req.getDiscount() : BigDecimal.ZERO);
        inv.setNotes(req.getNotes());

        inv.getItems().clear();
        inv.getItems().addAll(buildItems(req.getItems(), inv));
        calculateAndSetTotals(inv);

        Invoice saved = invoiceRepository.save(inv);
        eventService.syncEventFinancials(event.getId());
        return toResponse(saved);
    }

    /**
     * MARK FULLY PAID — core finance coordination:
     * 1. Creates Payment record (remaining amount)
     * 2. Sets invoice status = paid
     * 3. Creates Account income entry (auto-created)
     * 4. Syncs event financials
     */
    @Transactional
    public InvoiceResponse markAsPaid(Long invId, String method, String reference,
                                      String notes, LocalDate date) {
        Invoice inv = getOrThrow(invId);
        BigDecimal alreadyPaid = paymentRepository.sumByInvoiceId(invId);
        BigDecimal remaining   = inv.getGrandTotal().subtract(alreadyPaid).max(BigDecimal.ZERO);

        if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalStateException("Invoice is already fully paid.");
        }

        LocalDate payDate = date != null ? date : LocalDate.now();

        // 1. Create payment record
        Payment payment = Payment.builder()
                .invoice(inv)
                .invoiceNo(inv.getInvNo())
                .customer(inv.getCustomer())
                .eventId(inv.getEvent().getId())
                .amount(remaining)
                .method(method != null ? method : "Cash")
                .date(payDate)
                .reference(reference != null ? reference : "AUTO-" + inv.getInvNo())
                .notes(notes != null ? notes : "Marked as paid")
                .isAutoCreated(true)
                .build();
        paymentRepository.save(payment);

        // 2. Update invoice
        inv.setPaidAmount(inv.getGrandTotal());
        inv.setStatus(InvoiceStatus.paid);
        invoiceRepository.save(inv);

        // 3. Create account income entry
        accountRepository.save(Account.builder()
                .type("income")
                .category("Catering Revenue")
                .description("Invoice " + inv.getInvNo() + " – " +
                        inv.getCustomer().getName() + " (" + inv.getEvent().getName() + ")")
                .amount(remaining)
                .date(payDate)
                .reference(inv.getInvNo())
                .invoiceId(invId)
                .eventId(inv.getEvent().getId())
                .isAutoCreated(true)
                .build());

        // 4. Sync event
        eventService.syncEventFinancials(inv.getEvent().getId());

        return toResponse(getOrThrow(invId));
    }

    /**
     * RECORD PARTIAL PAYMENT:
     * - Creates payment record
     * - Updates invoice paidAmount + status
     * - If now fully paid: creates account income entry
     * - Syncs event
     */
    @Transactional
    public InvoiceResponse recordPartialPayment(Long invId, PartialPaymentRequest req) {
        Invoice inv = getOrThrow(invId);
        BigDecimal alreadyPaid = paymentRepository.sumByInvoiceId(invId);
        BigDecimal remaining   = inv.getGrandTotal().subtract(alreadyPaid).max(BigDecimal.ZERO);

        if (req.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Amount must be positive.");
        }
        if (req.getAmount().compareTo(remaining) > 0) {
            throw new IllegalArgumentException(
                    "Amount ₹" + req.getAmount() + " exceeds remaining balance ₹" + remaining);
        }

        LocalDate payDate = req.getDate() != null ? req.getDate() : LocalDate.now();

        // Create payment
        paymentRepository.save(Payment.builder()
                .invoice(inv)
                .invoiceNo(inv.getInvNo())
                .customer(inv.getCustomer())
                .eventId(inv.getEvent().getId())
                .amount(req.getAmount())
                .method(req.getMethod() != null ? req.getMethod() : "Cash")
                .date(payDate)
                .reference(req.getReference())
                .notes(req.getNotes())
                .isAutoCreated(false)
                .build());

        // Recalculate from all payments
        BigDecimal newTotalPaid = paymentRepository.sumByInvoiceId(invId);
        inv.setPaidAmount(newTotalPaid);

        if (newTotalPaid.compareTo(inv.getGrandTotal()) >= 0) {
            inv.setStatus(InvoiceStatus.paid);
            // Create account income entry — invoice is now fully paid
            accountRepository.save(Account.builder()
                    .type("income")
                    .category("Catering Revenue")
                    .description("Invoice " + inv.getInvNo() + " fully paid – " +
                            inv.getCustomer().getName() + " (" + inv.getEvent().getName() + ")")
                    .amount(inv.getGrandTotal())
                    .date(payDate)
                    .reference(inv.getInvNo())
                    .invoiceId(invId)
                    .eventId(inv.getEvent().getId())
                    .isAutoCreated(true)
                    .build());
        } else {
            inv.setStatus(newTotalPaid.compareTo(BigDecimal.ZERO) > 0
                    ? InvoiceStatus.partial : InvoiceStatus.unpaid);
        }

        invoiceRepository.save(inv);
        eventService.syncEventFinancials(inv.getEvent().getId());
        return toResponse(getOrThrow(invId));
    }

    @Transactional
    public void delete(Long id) {
        Invoice inv = getOrThrow(id);
        Long eventId = inv.getEvent().getId();

        // Remove linked payments and account entries
        paymentRepository.findByInvoice_Id(id).forEach(paymentRepository::delete);
        accountRepository.findByInvoiceId(id).forEach(accountRepository::delete);

        invoiceRepository.delete(inv);
        eventService.syncEventFinancials(eventId);
    }

    // ── HELPERS ───────────────────────────────────────────────────────────

    public BigDecimal calcPendingDues() {
        // Use efficient DB aggregation instead of loading all invoices
        return invoiceRepository.sumPendingDues();
    }

    private List<InvoiceItem> buildItems(List<InvoiceItemRequest> reqs, Invoice inv) {
        List<InvoiceItem> items = new ArrayList<>();
        if (reqs == null) return items;
        int order = 0;
        for (InvoiceItemRequest r : reqs) {
            BigDecimal qty  = r.getQuantity()  != null ? r.getQuantity()  : BigDecimal.ONE;
            BigDecimal rate = r.getRate()       != null ? r.getRate()      : BigDecimal.ZERO;
            BigDecimal tax  = r.getTaxPercent() != null ? r.getTaxPercent(): BigDecimal.ZERO;
            items.add(InvoiceItem.builder()
                    .invoice(inv)
                    .description(r.getDescription())
                    .quantity(qty).unit(r.getUnit()).rate(rate).taxPercent(tax)
                    .amount(qty.multiply(rate))
                    .sortOrder(r.getSortOrder() != null ? r.getSortOrder() : order)
                    .build());
            order++;
        }
        return items;
    }

    private void calculateAndSetTotals(Invoice inv) {
        var inputs = inv.getItems().stream()
                .map(i -> new FinanceCalculationService.LineItemInput(
                        i.getQuantity(), i.getRate(), i.getTaxPercent()))
                .toList();
        var totals = financeCalc.calculate(inputs, inv.getDiscount());
        inv.setSubtotal(totals.subtotal());
        inv.setDiscountAmount(totals.discountAmount());
        inv.setTaxAmount(totals.taxAmount());
        inv.setGrandTotal(totals.grandTotal());
    }

    public Invoice getOrThrow(Long id) {
        return invoiceRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Invoice not found: " + id));
    }

    private InvoiceStatus parseStatus(String s) {
        if (s == null || s.isBlank()) return null;
        try { return InvoiceStatus.valueOf(s); } catch (Exception e) { return null; }
    }

    private String blank(String s) { return (s == null || s.isBlank()) ? null : s; }

    public InvoiceResponse toResponse(Invoice inv) {
        BigDecimal paidAmt = paymentRepository.sumByInvoiceId(inv.getId());
        BigDecimal balance = inv.getGrandTotal().subtract(paidAmt).max(BigDecimal.ZERO);
        boolean inAccounts = accountRepository.findByInvoiceId(inv.getId())
                .stream().anyMatch(a -> "income".equals(a.getType()));
        boolean isOverdue  = inv.getDueDate() != null
                && inv.getDueDate().isBefore(LocalDate.now())
                && inv.getStatus() != InvoiceStatus.paid;
        int daysPastDue = isOverdue
                ? (int) ChronoUnit.DAYS.between(inv.getDueDate(), LocalDate.now()) : 0;

        return InvoiceResponse.builder()
                .id(inv.getId()).invNo(inv.getInvNo())
                .customerId(inv.getCustomer().getId())
                .customerName(inv.getCustomer().getName())
                .customerPhone(inv.getCustomer().getPhone())
                .customerAddress(inv.getCustomer().getAddress())
                .eventId(inv.getEvent().getId())
                .eventName(inv.getEvent().getName())
                .quotationId(inv.getQuotationId())
                .date(inv.getDate()).dueDate(inv.getDueDate())
                .status(inv.getStatus().name())
                .discount(inv.getDiscount())
                .subtotal(inv.getSubtotal())
                .discountAmount(inv.getDiscountAmount())
                .taxAmount(inv.getTaxAmount())
                .grandTotal(inv.getGrandTotal())
                .paidAmount(paidAmt)
                .balanceDue(balance)
                .isOverdue(isOverdue).daysPastDue(daysPastDue)
                .inAccounts(inAccounts)
                .notes(inv.getNotes())
                .items(inv.getItems().stream().map(i -> InvoiceItemResponse.builder()
                        .id(i.getId()).description(i.getDescription())
                        .quantity(i.getQuantity()).unit(i.getUnit()).rate(i.getRate())
                        .taxPercent(i.getTaxPercent()).amount(i.getAmount())
                        .sortOrder(i.getSortOrder())
                        .build()).toList())
                .createdAt(inv.getCreatedAt()).updatedAt(inv.getUpdatedAt())
                .build();
    }
}