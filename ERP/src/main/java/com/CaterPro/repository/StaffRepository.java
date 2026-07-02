package com.CaterPro.repository;
import com.CaterPro.entity.Staff;
import com.CaterPro.enums.Department;
import com.CaterPro.enums.StaffStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;

public interface StaffRepository extends JpaRepository<Staff, Long> {
    @Query("SELECT s FROM Staff s WHERE " +
            "(:search IS NULL OR LOWER(s.name) LIKE LOWER(CONCAT('%',:search,'%'))) " +
            "AND (:status IS NULL OR s.status = :status) " +
            "AND (:dept IS NULL OR s.department = :dept)")
    Page<Staff> findAllWithFilters(@Param("search") String search,
                                   @Param("status") StaffStatus status,
                                   @Param("dept") Department dept,
                                   Pageable pageable);
    List<Staff> findByStatusOrderByNameAsc(StaffStatus status);
    long countByStatus(StaffStatus status);
    @Query("SELECT COALESCE(SUM(s.salary),0) FROM Staff s WHERE s.status = 'active'")
    BigDecimal totalActiveSalary();
}