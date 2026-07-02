package com.CaterPro.repository;

import com.CaterPro.entity.Invoice;
import com.CaterPro.enums.InvoiceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    @Query("SELECT i FROM Invoice i JOIN i.customer c JOIN i.event e WHERE " +
            "(:search IS NULL OR LOWER(i.invNo) LIKE LOWER(CONCAT('%',:search,'%')) " +
            "OR LOWER(c.name) LIKE LOWER(CONCAT('%',:search,'%'))) " +
            "AND (:status IS NULL OR i.status = :status) " +
            "AND (:customerId IS NULL OR c.id = :customerId) " +
            "AND (:eventId IS NULL OR e.id = :eventId)")
    Page<Invoice> findAllWithFilters(@Param("search") String search,
                                     @Param("status") InvoiceStatus status,
                                     @Param("customerId") Long customerId,
                                     @Param("eventId") Long eventId,
                                     Pageable pageable);

    List<Invoice> findByEvent_Id(Long eventId);

    List<Invoice> findByDueDateBeforeAndStatusNot(LocalDate date, InvoiceStatus status);

    List<Invoice> findByStatusNot(InvoiceStatus status);

    long countByStatus(InvoiceStatus status);

    @Query("SELECT COALESCE(SUM(i.grandTotal), 0) FROM Invoice i")
    BigDecimal sumGrandTotal();

    @Query("SELECT COALESCE(SUM(i.grandTotal), 0) FROM Invoice i WHERE i.status = 'paid'")
    BigDecimal sumPaidTotal();

    /**
     * Efficient pending dues: sum of (grandTotal - paidAmount) for all non-paid invoices.
     * Uses DB-level computation instead of loading all invoices into memory.
     */
    @Query("SELECT COALESCE(SUM(i.grandTotal - i.paidAmount), 0) FROM Invoice i WHERE i.status <> 'paid'")
    BigDecimal sumPendingDues();
}