package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
public class AccountResponse {
    private Long id;
    private String type;
    private String category;
    private String description;
    private BigDecimal amount;
    private LocalDate date;
    private String reference;
    private Long invoiceId;
    private Long eventId;
    private Boolean isAutoCreated;
    private LocalDateTime createdAt;
}