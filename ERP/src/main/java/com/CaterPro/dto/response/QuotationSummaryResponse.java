package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
public class QuotationSummaryResponse {
    private Long id;
    private String qno;
    private String customerName;
    private String eventName;
    private BigDecimal grandTotal;
    private String status;
    private LocalDate date;
}
