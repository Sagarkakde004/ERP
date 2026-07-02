package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class QuotationResponse {
    private Long id;
    private String qno;
    private Long customerId;
    private String customerName;
    private String customerPhone;
    private String customerAddress;
    private Long eventId;
    private String eventName;
    private LocalDate date;
    private LocalDate validTill;
    private String status;
    private BigDecimal discount;
    private BigDecimal subtotal;
    private BigDecimal discountAmount;
    private BigDecimal taxAmount;
    private BigDecimal grandTotal;
    private String notes;
    private List<QuotationItemResponse> items;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
