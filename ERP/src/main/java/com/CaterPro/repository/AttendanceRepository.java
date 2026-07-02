package com.CaterPro.repository;

import com.CaterPro.entity.Attendance;
import com.CaterPro.enums.AttendanceStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByDate(LocalDate date);

    Optional<Attendance> findByStaff_IdAndDate(Long staffId, LocalDate date);

    List<Attendance> findByStaff_IdAndDateBetween(Long staffId, LocalDate from, LocalDate to);

    long countByDateAndStatus(LocalDate date, AttendanceStatus status);

    @Query("SELECT a FROM Attendance a JOIN FETCH a.staff WHERE " +
            "FUNCTION('TO_CHAR',a.date,'YYYY-MM') = :month")
    List<Attendance> findByMonth(@Param("month") String month);
}
