package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class InvoiceResponse {
    private Long id;
    private String invNo;
    private Long customerId;
    private String customerName;
    private String customerPhone;
    private String customerAddress;
    private Long eventId;
    private String eventName;
    private Long quotationId;
    private LocalDate date;
    private LocalDate dueDate;
    private String status;
    private BigDecimal discount;
    private BigDecimal subtotal;
    private BigDecimal discountAmount;
    private BigDecimal taxAmount;
    private BigDecimal grandTotal;
    private BigDecimal paidAmount;
    private BigDecimal balanceDue;
    private Boolean isOverdue;
    private Integer daysPastDue;
    private Boolean inAccounts;
    private String notes;
    private List<InvoiceItemResponse> items;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
