package com.CaterPro.repository;
import com.CaterPro.entity.Customer;
import com.CaterPro.enums.CustomerType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;
public interface CustomerRepository extends JpaRepository<Customer, Long> {
    @Query(value = """
SELECT *
FROM customers c
WHERE
(
    CAST(:search AS text) IS NULL
    OR c.name ILIKE CONCAT('%', CAST(:search AS text), '%')
    OR c.phone ILIKE CONCAT('%', CAST(:search AS text), '%')
    OR c.email ILIKE CONCAT('%', CAST(:search AS text), '%')
    OR c.city ILIKE CONCAT('%', CAST(:search AS text), '%')
)
AND
(
    :type IS NULL
    OR c.type = CAST(:type AS text)
)
ORDER BY c.created_at DESC
""",
            countQuery = """
SELECT COUNT(*)
FROM customers c
WHERE
(
    CAST(:search AS text) IS NULL
    OR c.name ILIKE CONCAT('%', CAST(:search AS text), '%')
    OR c.phone ILIKE CONCAT('%', CAST(:search AS text), '%')
    OR c.email ILIKE CONCAT('%', CAST(:search AS text), '%')
    OR c.city ILIKE CONCAT('%', CAST(:search AS text), '%')
)
AND
(
    :type IS NULL
    OR c.type = CAST(:type AS text)
)
""",
            nativeQuery = true)
    Page<Customer> findAllWithFilters(
            @Param("search") String search,
            @Param("type") String type,
            Pageable pageable
    );
    List<Customer> findAllByOrderByNameAsc(); long countByType(CustomerType type);
}
