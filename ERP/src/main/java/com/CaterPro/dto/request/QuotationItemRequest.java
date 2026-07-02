package com.CaterPro.dto.request;

import lombok.Data;

import java.math.BigDecimal;

@Data
public class QuotationItemRequest {
    private String description;
    private BigDecimal quantity;
    private String unit;
    private BigDecimal rate;
    private BigDecimal taxPercent;
    private Integer sortOrder;
    private Boolean isPkg;
    private Long pkgId;
    private String pkgName;
}
