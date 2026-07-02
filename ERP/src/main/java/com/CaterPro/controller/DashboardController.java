package com.CaterPro.controller;

import com.CaterPro.dto.response.EventResponse;
import com.CaterPro.dto.response.PaymentResponse;
import com.CaterPro.service.DashboardService;
import com.CaterPro.service.EventService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;
    private final EventService     eventService;

    @GetMapping("/stats")
    public ResponseEntity<Map<String,Object>> getStats() {
        return ResponseEntity.ok(dashboardService.getStats());
    }

    @GetMapping("/upcoming-events")
    public ResponseEntity<List<EventResponse>> getUpcomingEvents(
            @RequestParam(defaultValue = "5") int limit) {
        return ResponseEntity.ok(eventService.getUpcoming(limit));
    }

    @GetMapping("/revenue-trend")
    public ResponseEntity<List<Map<String,Object>>> getRevenueTrend(
            @RequestParam(defaultValue = "6") int months) {
        return ResponseEntity.ok(dashboardService.getRevenueTrend(months));
    }

    @GetMapping("/event-status-breakdown")
    public ResponseEntity<List<Map<String,Object>>> getEventStatusBreakdown() {
        return ResponseEntity.ok(dashboardService.getEventStatusBreakdown());
    }

    @GetMapping("/pending-dues-summary")
    public ResponseEntity<List<Map<String,Object>>> getPendingDuesSummary() {
        return ResponseEntity.ok(dashboardService.getPendingDuesSummary());
    }
}