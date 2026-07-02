package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class QuotationItemResponse {
    private Long id;
    private String description;
    private BigDecimal quantity;
    private String unit;
    private BigDecimal rate;
    private BigDecimal taxPercent;
    private BigDecimal amount;
    private Integer sortOrder;
    private Boolean isPkg;
    private Long pkgId;
    private String pkgName;
}
