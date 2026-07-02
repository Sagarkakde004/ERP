package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
public class PaymentResponse {
    private Long id;
    private Long invoiceId;
    private String invoiceNo;
    private Long customerId;
    private String customerName;
    private Long eventId;
    private String eventName;
    private BigDecimal amount;
    private String method;
    private LocalDate date;
    private String reference;
    private String notes;
    private Boolean isAutoCreated;
    private Boolean inAccounts;
    private LocalDateTime createdAt;
}
