package com.CaterPro.repository;

import com.CaterPro.entity.SavedPackage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SavedPackageRepository extends JpaRepository<SavedPackage, Long> {
    @Query("SELECT sp FROM SavedPackage sp JOIN FETCH sp.event JOIN FETCH sp.customer " +
            "WHERE (:eventId IS NULL OR sp.event.id = :eventId) " +
            "AND (:customerId IS NULL OR sp.customer.id = :customerId) " +
            "ORDER BY sp.createdAt DESC")
    List<SavedPackage> findAllWithFilters(@Param("eventId") Long eventId,
                                          @Param("customerId") Long customerId);
    boolean existsByPkgNo(String pkgNo);
}