package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
public class EventResponse {
    private Long id;
    private String name;
    private Long customerId;
    private String customerName;
    private String customerPhone;
    private String type;
    private LocalDate date;
    private String venue;
    private Integer guestCount;
    private String status;
    private BigDecimal budget;
    private BigDecimal paid;
    private BigDecimal balance;
    private Long quotationId;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
