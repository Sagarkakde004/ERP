package com.CaterPro.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class QuotationRequest {
    @NotNull(message = "Customer is required")
    private Long customerId;
    @NotNull(message = "Event is required")
    private Long eventId;
    private LocalDate date;
    private LocalDate validTill;
    private String status;
    private BigDecimal discount;
    private String notes;
    private List<QuotationItemRequest> items;
}
