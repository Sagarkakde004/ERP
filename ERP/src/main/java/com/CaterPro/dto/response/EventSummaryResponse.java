package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;

@Data
@Builder
public class EventSummaryResponse {
    private Long id;
    private String name;
    private LocalDate date;
    private Integer guestCount;
    private String status;
    private String customerName;
    private Long customerId;
    private Long quotationId;
}
