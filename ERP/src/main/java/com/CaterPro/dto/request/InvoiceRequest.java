package com.CaterPro.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class InvoiceRequest {
    @NotNull(message = "Customer is required")
    private Long customerId;
    @NotNull(message = "Event is required")
    private Long eventId;
    private Long quotationId;
    private LocalDate date;
    private LocalDate dueDate;
    private String status;
    private BigDecimal discount;
    private String notes;
    private List<InvoiceItemRequest> items;
    // Mark paid now flow
    private Boolean markPaidNow;
    private String paymentMethod;
    private LocalDate paymentDate;
    private String paymentReference;
    private String paymentNotes;
}
