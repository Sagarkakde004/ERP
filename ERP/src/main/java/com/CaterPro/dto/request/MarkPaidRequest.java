package com.CaterPro.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.time.LocalDate;

@Data
public class MarkPaidRequest {
    @NotBlank(message = "Payment method is required")
    private String method;
    private LocalDate date;
    private String reference;
    private String notes;
}
