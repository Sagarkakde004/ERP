package com.CaterPro.repository;

import com.CaterPro.entity.Payment;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import org.springframework.data.domain.Pageable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByInvoice_Id(Long invoiceId);

    List<Payment> findByCustomer_IdOrderByDateDesc(Long customerId);

    Page<Payment> findAllByOrderByDateDesc(Pageable pageable);

    @Query("SELECT COALESCE(SUM(p.amount),0) FROM Payment p WHERE p.invoice.id = :invoiceId")
    BigDecimal sumByInvoiceId(@Param("invoiceId") Long invoiceId);

    @Query("SELECT COALESCE(SUM(p.amount),0) FROM Payment p")
    BigDecimal totalCollected();

    @Query("SELECT COALESCE(SUM(p.amount),0) FROM Payment p WHERE p.date >= :from AND p.date <= :to")
    BigDecimal sumByDateRange(@Param("from") LocalDate from, @Param("to") LocalDate to);

    List<Payment> findByEventIdOrderByDateDesc(Long eventId);
}
