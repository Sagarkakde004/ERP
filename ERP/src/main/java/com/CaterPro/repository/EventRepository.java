package com.CaterPro.repository;

import com.CaterPro.entity.Event;
import com.CaterPro.enums.EventStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface EventRepository extends JpaRepository<Event, Long> {

    @Query(value = """
    SELECT e.*
    FROM events e
    JOIN customers c ON c.id = e.customer_id
    WHERE
    (
        CAST(:search AS text) IS NULL
        OR e.name ILIKE CONCAT('%', CAST(:search AS text), '%')
        OR c.name ILIKE CONCAT('%', CAST(:search AS text), '%')
    )
    AND
    (
        :status IS NULL
        OR e.status = CAST(:status AS text)
    )
    AND
    (
        :customerId IS NULL
        OR c.id = :customerId
    )
    ORDER BY e.date DESC
    """,

            countQuery = """
    SELECT COUNT(*)
    FROM events e
    JOIN customers c ON c.id = e.customer_id
    WHERE
    (
        CAST(:search AS text) IS NULL
        OR e.name ILIKE CONCAT('%', CAST(:search AS text), '%')
        OR c.name ILIKE CONCAT('%', CAST(:search AS text), '%')
    )
    AND
    (
        :status IS NULL
        OR e.status = CAST(:status AS text)
    )
    AND
    (
        :customerId IS NULL
        OR c.id = :customerId
    )
    """,

            nativeQuery = true)
    Page<Event> findAllWithFilters(
            @Param("search") String search,
            @Param("status") String status,
            @Param("customerId") Long customerId,
            Pageable pageable
    );

    List<Event> findByCustomer_IdOrderByDateDesc(Long customerId);

    List<Event> findByStatusAndDateGreaterThanEqualOrderByDateAsc(EventStatus status, LocalDate date);

    long countByStatus(EventStatus status);
}
