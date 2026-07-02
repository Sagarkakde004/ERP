package com.CaterPro.service;

import com.CaterPro.dto.request.AttendanceRequest;
import com.CaterPro.dto.request.BulkAttendanceRequest;
import com.CaterPro.dto.response.AttendanceResponse;
import com.CaterPro.entity.Attendance;
import com.CaterPro.entity.Staff;
import com.CaterPro.enums.AttendanceStatus;
import com.CaterPro.enums.StaffStatus;
import com.CaterPro.repository.AttendanceRepository;
import com.CaterPro.repository.StaffRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final StaffRepository      staffRepository;

    public Map<String, Object> getDailyAttendance(LocalDate date) {
        List<Attendance> records = attendanceRepository.findByDate(date);
        long active  = staffRepository.countByStatus(StaffStatus.active);
        long present = attendanceRepository.countByDateAndStatus(date, AttendanceStatus.present);
        long absent  = attendanceRepository.countByDateAndStatus(date, AttendanceStatus.absent);
        long halfday = attendanceRepository.countByDateAndStatus(date, AttendanceStatus.halfday);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("date",       date.toString());
        result.put("present",    present);
        result.put("absent",     absent);
        result.put("halfday",    halfday);
        result.put("notMarked",  active - records.size());
        result.put("totalActive", active);
        result.put("records",    records.stream().map(this::toResponse).toList());
        return result;
    }

    @Transactional
    public AttendanceResponse markAttendance(AttendanceRequest req) {
        Staff staff = staffRepository.findById(req.getStaffId())
                .orElseThrow(() -> new EntityNotFoundException("Staff not found: " + req.getStaffId()));

        AttendanceStatus status;
        try {
            status = AttendanceStatus.valueOf(req.getStatus());
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid status: " + req.getStatus());
        }

        Attendance att = attendanceRepository
                .findByStaff_IdAndDate(req.getStaffId(), req.getDate())
                .orElse(Attendance.builder().staff(staff).date(req.getDate()).build());

        att.setStatus(status);
        att.setInTime(req.getInTime());
        att.setOutTime(req.getOutTime());
        att.setNotes(req.getNotes());
        return toResponse(attendanceRepository.save(att));
    }

    @Transactional
    public Map<String, Object> bulkMarkPresent(BulkAttendanceRequest req) {
        LocalDate date = req.getDate() != null ? req.getDate() : LocalDate.now();
        AttendanceStatus status = (req.getStatus() != null)
                ? AttendanceStatus.valueOf(req.getStatus())
                : AttendanceStatus.present;

        List<Staff> staffList = (req.getStaffIds() != null && !req.getStaffIds().isEmpty())
                ? staffRepository.findAllById(req.getStaffIds())
                : staffRepository.findByStatusOrderByNameAsc(StaffStatus.active);

        int marked = 0;
        for (Staff s : staffList) {
            if (attendanceRepository.findByStaff_IdAndDate(s.getId(), date).isEmpty()) {
                attendanceRepository.save(Attendance.builder()
                        .staff(s).date(date).status(status)
                        .inTime(LocalTime.of(9, 0))
                        .outTime(LocalTime.of(18, 0))
                        .build());
                marked++;
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("date",       date.toString());
        result.put("markedCount", marked);
        result.put("status",     status.name());
        return result;
    }

    public Map<String, Object> getMonthlyReport(int year, int month) {
        String monthKey = String.format("%d-%02d", year, month);
        List<Attendance> allAtt = attendanceRepository.findByMonth(monthKey);

        Map<Long, List<Attendance>> byStaff = allAtt.stream()
                .collect(Collectors.groupingBy(a -> a.getStaff().getId()));

        List<Staff> active = staffRepository.findByStatusOrderByNameAsc(StaffStatus.active);

        List<Map<String, Object>> staffReports = active.stream().map(s -> {
            List<Attendance> sAtt = byStaff.getOrDefault(s.getId(), List.of());
            long pr    = sAtt.stream().filter(a -> a.getStatus() == AttendanceStatus.present).count();
            long ab    = sAtt.stream().filter(a -> a.getStatus() == AttendanceStatus.absent).count();
            long hd    = sAtt.stream().filter(a -> a.getStatus() == AttendanceStatus.halfday).count();
            int  total = sAtt.size();
            double pct = total > 0 ? (pr + hd * 0.5) / total * 100 : 0;

            BigDecimal estSalary = (s.getSalary() != null && total > 0)
                    ? s.getSalary().multiply(BigDecimal.valueOf(pct / 100))
                    .setScale(0, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("staffId",        s.getId());
            m.put("staffName",      s.getName());
            m.put("role",           s.getRole());
            m.put("department",     s.getDepartment().name());
            m.put("present",        pr);
            m.put("absent",         ab);
            m.put("halfday",        hd);
            m.put("totalDays",      total);
            m.put("percentage",     Math.round(pct));
            m.put("estimatedSalary", estSalary);
            return m;
        }).toList();

        double overallRate = 0;

        if (!staffReports.isEmpty()) {

            long totalPresent = staffReports.stream()
                    .mapToLong(r -> ((Number) r.get("present")).longValue())
                    .sum();

            long totalDays = staffReports.stream()
                    .mapToLong(r -> ((Number) r.getOrDefault("totalDays", 0)).longValue())
                    .sum();

            if (totalDays > 0) {
                overallRate = (double) totalPresent / totalDays * 100;
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("month",               month);
        result.put("year",                year);
        result.put("monthName",           YearMonth.of(year, month)
                .format(DateTimeFormatter.ofPattern("MMMM yyyy")));
        result.put("staffReports",        staffReports);
        result.put("overallPresenceRate", Math.round(overallRate));
        return result;
    }

    private AttendanceResponse toResponse(Attendance a) {
        return AttendanceResponse.builder()
                .id(a.getId())
                .staffId(a.getStaff().getId())
                .staffName(a.getStaff().getName())
                .staffRole(a.getStaff().getRole())
                .staffDepartment(a.getStaff().getDepartment().name())
                .date(a.getDate())
                .status(a.getStatus().name())
                .inTime(a.getInTime())
                .outTime(a.getOutTime())
                .notes(a.getNotes())
                .build();
    }
}