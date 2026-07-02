package com.CaterPro.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class EventRequest {
    @NotBlank(message = "Event name is required")
    private String name;
    @NotNull(message = "Customer is required")
    private Long customerId;
    private String type;
    @NotNull(message = "Date is required")
    private LocalDate date;
    private String venue;
    private Integer guestCount;
    private BigDecimal budget;
    private String status;
    private String notes;
}
