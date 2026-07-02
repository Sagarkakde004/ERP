package com.CaterPro.controller;
import com.CaterPro.dto.request.AttendanceRequest;
import com.CaterPro.dto.request.BulkAttendanceRequest;
import com.CaterPro.dto.response.AttendanceResponse;
import com.CaterPro.service.AttendanceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.Map;

@RestController @RequestMapping("/api/attendance") @RequiredArgsConstructor
public class AttendanceController {
    private final AttendanceService attendanceService;

    @GetMapping("/daily")
    public ResponseEntity<Map<String,Object>> getDaily(
            @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(attendanceService.getDailyAttendance(
                date != null ? date : LocalDate.now()));
    }

    @PostMapping("/mark")
    public ResponseEntity<AttendanceResponse> mark(@Valid @RequestBody AttendanceRequest req) {
        return ResponseEntity.ok(attendanceService.markAttendance(req));
    }

    @PostMapping("/bulk-present")
    public ResponseEntity<Map<String,Object>> bulkPresent(@RequestBody BulkAttendanceRequest req) {
        return ResponseEntity.ok(attendanceService.bulkMarkPresent(req));
    }

    @GetMapping("/monthly")
    public ResponseEntity<Map<String,Object>> getMonthly(
            @RequestParam int year, @RequestParam int month) {
        return ResponseEntity.ok(attendanceService.getMonthlyReport(year, month));
    }
}