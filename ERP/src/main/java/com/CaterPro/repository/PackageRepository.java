package com.CaterPro.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import com.CaterPro.entity.Package;

public interface PackageRepository extends JpaRepository<Package, Long> {
    @Query("SELECT DISTINCT p FROM Package p " +
            "LEFT JOIN FETCH p.sections s LEFT JOIN FETCH s.items " +
            "WHERE p.isActive = true ORDER BY p.id")
    List<Package> findAllActiveWithDetails();
}
