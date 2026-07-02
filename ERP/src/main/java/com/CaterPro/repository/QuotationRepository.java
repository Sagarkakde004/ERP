package com.CaterPro.repository;

import com.CaterPro.enums.QuotationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import com.CaterPro.entity.Quotation;
import org.springframework.data.repository.query.Param;

import org.springframework.data.domain.Pageable;
import java.util.List;
import java.util.Optional;

public interface QuotationRepository extends JpaRepository<Quotation, Long> {
    @Query("SELECT q FROM Quotation q JOIN q.customer c JOIN q.event e WHERE " +
            "(:search IS NULL OR LOWER(q.qno) LIKE LOWER(CONCAT('%',:search,'%')) " +
            "OR LOWER(c.name) LIKE LOWER(CONCAT('%',:search,'%'))) " +
            "AND (:status IS NULL OR q.status = :status) " +
            "AND (:customerId IS NULL OR c.id = :customerId) " +
            "AND (:eventId IS NULL OR e.id = :eventId)")
    Page<Quotation> findAllWithFilters(@Param("search") String search,
                                                           @Param("status") QuotationStatus status,
                                                           @Param("customerId") Long customerId,
                                                           @Param("eventId") Long eventId,
                                                           Pageable pageable);

    List<Quotation> findByEvent_Id(Long eventId);

    Optional<Quotation> findByQno(String qno);

    boolean existsByEvent_IdAndStatus(Long eventId, QuotationStatus status);

    long countByStatus(QuotationStatus status);
}
