package com.CaterPro.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class PartialPaymentRequest {
    @NotNull
    @Positive(message = "Amount must be positive")
    private BigDecimal amount;
    private String method;
    private LocalDate date;
    private String reference;
    private String notes;
}
