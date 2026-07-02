package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class PackageQuoteResponse {
    private Long packageId;
    private String packageName;
    private Integer guestCount;
    private BigDecimal perPlate;
    private BigDecimal total;
}
