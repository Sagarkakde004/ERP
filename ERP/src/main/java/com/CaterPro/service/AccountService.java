package com.CaterPro.service;

import com.CaterPro.dto.request.ExpenseRequest;
import com.CaterPro.dto.response.AccountResponse;
import com.CaterPro.entity.Account;
import com.CaterPro.repository.AccountRepository;
import com.CaterPro.repository.EventRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AccountService {

    private final AccountRepository accountRepository;
    private final EventRepository   eventRepository;
    private final InvoiceService    invoiceService;

    public Page<AccountResponse> findAll(String type, int page, int size) {
        Pageable p = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "date"));
        return (type != null && !type.isBlank())
                ? accountRepository.findByTypeOrderByDateDesc(type, p).map(this::toResponse)
                : accountRepository.findAllByOrderByDateDesc(p).map(this::toResponse);
    }

    public Map<String, Object> getStats() {
        BigDecimal income  = accountRepository.sumByType("income");
        BigDecimal expense = accountRepository.sumByType("expense");
        return Map.of(
                "totalIncome",        income,
                "totalExpenses",      expense,
                "netBalance",         income.subtract(expense),
                "pendingOutstanding", invoiceService.calcPendingDues()
        );
    }

    public Map<String, Object> getBalanceSheet() {
        BigDecimal totalIncome   = accountRepository.sumByType("income");
        BigDecimal totalExpense  = accountRepository.sumByType("expense");
        BigDecimal netProfit     = totalIncome.subtract(totalExpense);
        BigDecimal pending       = invoiceService.calcPendingDues();

        // Expenses grouped by category
        Map<String, BigDecimal> expensesByCategory = new LinkedHashMap<>();
        for (Object[] row : accountRepository.expensesByCategory()) {
            expensesByCategory.put((String) row[0], (BigDecimal) row[1]);
        }

        // Income entries list
        List<Map<String, Object>> incomeEntries = new ArrayList<>();
        accountRepository.findByTypeOrderByDateDesc("income",
                PageRequest.of(0, 50)).forEach(a -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id",          a.getId());
            m.put("description", a.getDescription());
            m.put("amount",      a.getAmount());
            m.put("date",        a.getDate());
            m.put("reference",   a.getReference());
            incomeEntries.add(m);
        });

        // Event pipeline (confirmed events)
        List<Map<String, Object>> eventPipeline = new ArrayList<>();
        eventRepository.findAll().stream()
                .filter(e -> com.CaterPro.enums.EventStatus.confirmed.equals(e.getStatus()))
                .forEach(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id",         e.getId());
                    m.put("name",       e.getName());
                    m.put("budget",     e.getBudget());
                    m.put("paid",       e.getPaid());
                    m.put("balance",    e.getBalance());
                    m.put("guestCount", e.getGuestCount());
                    eventPipeline.add(m);
                });

        // Revenue trend (last 6 months)
        DateTimeFormatter fmt   = DateTimeFormatter.ofPattern("yyyy-MM");
        DateTimeFormatter label = DateTimeFormatter.ofPattern("MMM yyyy");
        List<Map<String, Object>> revenueTrend = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym  = YearMonth.now().minusMonths(i);
            String    key = ym.format(fmt);
            revenueTrend.add(Map.of(
                    "month",    ym.format(label),
                    "income",   accountRepository.incomeForMonth(key),
                    "expenses", accountRepository.expenseForMonth(key)
            ));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalIncome",        totalIncome);
        result.put("totalExpenses",      totalExpense);
        result.put("netProfit",          netProfit);
        result.put("expensesByCategory", expensesByCategory);
        result.put("pendingOutstanding", pending);
        result.put("eventPipeline",      eventPipeline);
        result.put("revenueTrend",       revenueTrend);
        result.put("incomeEntries",      incomeEntries);
        return result;
    }

    @Transactional
    public AccountResponse addExpense(ExpenseRequest req) {
        Account a = Account.builder()
                .type("expense")
                .category(req.getCategory())
                .description(req.getDescription())
                .amount(req.getAmount())
                .date(req.getDate() != null ? req.getDate() : LocalDate.now())
                .reference(req.getReference() != null ? req.getReference() : "")
                .isAutoCreated(false)
                .build();
        return toResponse(accountRepository.save(a));
    }

    @Transactional
    public void delete(Long id) {
        Account a = accountRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Account entry not found: " + id));
        if (Boolean.TRUE.equals(a.getIsAutoCreated())) {
            throw new IllegalStateException("Cannot delete auto-created invoice income entries.");
        }
        accountRepository.delete(a);
    }

    private AccountResponse toResponse(Account a) {
        return AccountResponse.builder()
                .id(a.getId()).type(a.getType()).category(a.getCategory())
                .description(a.getDescription()).amount(a.getAmount())
                .date(a.getDate()).reference(a.getReference())
                .invoiceId(a.getInvoiceId()).eventId(a.getEventId())
                .isAutoCreated(a.getIsAutoCreated()).createdAt(a.getCreatedAt())
                .build();
    }
}