package com.CaterPro.service;

import com.CaterPro.dto.response.PaymentResponse;
import com.CaterPro.entity.Invoice;
import com.CaterPro.entity.Payment;
import com.CaterPro.enums.InvoiceStatus;
import com.CaterPro.repository.*;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository  paymentRepository;
    private final InvoiceRepository  invoiceRepository;
    private final AccountRepository  accountRepository;
    private final EventService       eventService;
    private final InvoiceService     invoiceService;

    public Page<PaymentResponse> findAll(int page, int size) {
        Pageable p = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "date"));
        return paymentRepository.findAllByOrderByDateDesc(p).map(this::toResponse);
    }

    public Map<String, Object> getStats() {
        BigDecimal total     = paymentRepository.totalCollected();
        LocalDate  now       = LocalDate.now();
        BigDecimal thisMonth = paymentRepository.sumByDateRange(now.withDayOfMonth(1), now);
        BigDecimal inAccounts = accountRepository.sumByType("income");
        return Map.of(
                "totalCollected",    total,
                "thisMonth",         thisMonth,
                "pendingDues",       invoiceService.calcPendingDues(),
                "inAccounts",        inAccounts,
                "transactionCount",  paymentRepository.count()
        );
    }

    @Transactional
    public void delete(Long id) {
        Payment pay = paymentRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Payment not found: " + id));

        Invoice inv = pay.getInvoice();
        boolean wasPaid = inv.getStatus() == InvoiceStatus.paid;

        paymentRepository.delete(pay);

        // Recalculate paid amount
        BigDecimal newPaid = paymentRepository.sumByInvoiceId(inv.getId());
        Invoice freshInv = invoiceService.getOrThrow(inv.getId());
        freshInv.setPaidAmount(newPaid);

        if (newPaid.compareTo(freshInv.getGrandTotal()) >= 0) {
            freshInv.setStatus(InvoiceStatus.paid);
        } else {
            if (wasPaid) {
                // Remove account income entry since invoice is no longer fully paid
                accountRepository.findByInvoiceId(inv.getId())
                        .stream()
                        .filter(a -> "income".equals(a.getType()))
                        .forEach(accountRepository::delete);
            }
            freshInv.setStatus(newPaid.compareTo(BigDecimal.ZERO) > 0
                    ? InvoiceStatus.partial : InvoiceStatus.unpaid);
        }

        invoiceRepository.save(freshInv);

        if (inv.getEvent() != null) {
            eventService.syncEventFinancials(inv.getEvent().getId());
        }
    }

    private PaymentResponse toResponse(Payment p) {
        boolean inAcc = accountRepository.findByInvoiceId(p.getInvoice().getId())
                .stream().anyMatch(a -> "income".equals(a.getType()));

        String eventName = null;
        try {
            if (p.getInvoice().getEvent() != null) {
                eventName = p.getInvoice().getEvent().getName();
            }
        } catch (Exception e) {
            // lazy load failed - ignore
        }

        return PaymentResponse.builder()
                .id(p.getId())
                .invoiceId(p.getInvoice().getId())
                .invoiceNo(p.getInvoiceNo())
                .customerId(p.getCustomer().getId())
                .customerName(p.getCustomer().getName())
                .eventId(p.getEventId())
                .eventName(eventName)
                .amount(p.getAmount())
                .method(p.getMethod())
                .date(p.getDate())
                .reference(p.getReference())
                .notes(p.getNotes())
                .isAutoCreated(p.getIsAutoCreated())
                .inAccounts(inAcc)
                .createdAt(p.getCreatedAt())
                .build();
    }
}