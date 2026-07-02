package com.CaterPro.service;

import com.CaterPro.enums.AttendanceStatus;
import com.CaterPro.enums.EventStatus;
import com.CaterPro.enums.InvoiceStatus;
import com.CaterPro.enums.QuotationStatus;
import com.CaterPro.enums.StaffStatus;
import com.CaterPro.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final CustomerRepository   customerRepository;
    private final EventRepository      eventRepository;
    private final InvoiceRepository    invoiceRepository;
    private final PaymentRepository    paymentRepository;
    private final QuotationRepository  quotationRepository;
    private final StaffRepository      staffRepository;
    private final AttendanceRepository attendanceRepository;
    private final AccountRepository    accountRepository;
    private final InvoiceService       invoiceService;

    public Map<String, Object> getStats() {
        LocalDate today      = LocalDate.now();
        LocalDate monthStart = today.withDayOfMonth(1);

        BigDecimal totalRevenue   = paymentRepository.totalCollected();
        BigDecimal thisMonth      = paymentRepository.sumByDateRange(monthStart, today);
        long totalCustomers       = customerRepository.count();
        long totalEvents          = eventRepository.count();
        long pendingEvents        = eventRepository.countByStatus(EventStatus.pending);
        long confirmedEvents      = eventRepository.countByStatus(EventStatus.confirmed);
        long completedEvents      = eventRepository.countByStatus(EventStatus.completed);
        long totalInvoices        = invoiceRepository.count();
        long paidInvoices         = invoiceRepository.countByStatus(InvoiceStatus.paid);
        long totalStaff           = staffRepository.count();
        long activeStaff          = staffRepository.countByStatus(StaffStatus.active);
        long totalQuotations      = quotationRepository.count();
        long approvedQuots        = quotationRepository.countByStatus(QuotationStatus.approved);
        BigDecimal monthlyPayroll = staffRepository.totalActiveSalary();
        BigDecimal pendingDues    = invoiceService.calcPendingDues();
        long presentToday         = attendanceRepository.countByDateAndStatus(today, AttendanceStatus.present);
        long overdueCount         = invoiceRepository
                .findByDueDateBeforeAndStatusNot(today, InvoiceStatus.paid).size();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalRevenue",      totalRevenue);
        result.put("revenueThisMonth",  thisMonth);
        result.put("totalCustomers",    totalCustomers);
        result.put("totalEvents",       totalEvents);
        result.put("pendingEvents",     pendingEvents);
        result.put("confirmedEvents",   confirmedEvents);
        result.put("completedEvents",   completedEvents);
        result.put("totalInvoices",     totalInvoices);
        result.put("paidInvoices",      paidInvoices);
        result.put("pendingDues",       pendingDues);
        result.put("overdueCount",      overdueCount);
        result.put("totalStaff",        totalStaff);
        result.put("activeStaff",       activeStaff);
        result.put("staffPresentToday", presentToday);
        result.put("totalQuotations",   totalQuotations);
        result.put("approvedQuotations",approvedQuots);
        result.put("monthlyPayroll",    monthlyPayroll);
        return result;
    }

    public List<Map<String, Object>> getRevenueTrend(int months) {
        DateTimeFormatter fmt   = DateTimeFormatter.ofPattern("yyyy-MM");
        DateTimeFormatter label = DateTimeFormatter.ofPattern("MMM yyyy");
        List<Map<String, Object>> result = new ArrayList<>();
        for (int i = months - 1; i >= 0; i--) {
            YearMonth ym     = YearMonth.now().minusMonths(i);
            String    key    = ym.format(fmt);
            result.add(Map.of(
                    "month",    ym.format(label),
                    "income",   accountRepository.incomeForMonth(key),
                    "expenses", accountRepository.expenseForMonth(key)
            ));
        }
        return result;
    }

    public List<Map<String, Object>> getEventStatusBreakdown() {
        long total = eventRepository.count();
        if (total == 0) return List.of();
        return List.of(
                statusEntry("pending",   eventRepository.countByStatus(EventStatus.pending),   total),
                statusEntry("confirmed", eventRepository.countByStatus(EventStatus.confirmed), total),
                statusEntry("completed", eventRepository.countByStatus(EventStatus.completed), total),
                statusEntry("cancelled", eventRepository.countByStatus(EventStatus.cancelled), total)
        );
    }

    public List<Map<String, Object>> getPendingDuesSummary() {
        return invoiceRepository
                .findByDueDateBeforeAndStatusNot(LocalDate.now(), InvoiceStatus.paid)
                .stream()
                .sorted(Comparator.comparing(inv ->
                        inv.getDueDate() != null ? inv.getDueDate() : LocalDate.MAX))
                .limit(5)
                .map(inv -> {
                    BigDecimal paid = paymentRepository.sumByInvoiceId(inv.getId());
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("invoiceId",    inv.getId());
                    m.put("invoiceNo",    inv.getInvNo());
                    m.put("customerName", inv.getCustomer().getName());
                    m.put("balanceDue",   inv.getGrandTotal().subtract(paid).max(BigDecimal.ZERO));
                    m.put("dueDate",      inv.getDueDate() != null ? inv.getDueDate().toString() : "");
                    m.put("isOverdue",    inv.getDueDate() != null && inv.getDueDate().isBefore(LocalDate.now()));
                    return m;
                })
                .toList();
    }

    private Map<String, Object> statusEntry(String status, long count, long total) {
        return Map.of(
                "status",     status,
                "count",      count,
                "percentage", total > 0 ? Math.round((count * 100.0) / total) : 0
        );
    }
}