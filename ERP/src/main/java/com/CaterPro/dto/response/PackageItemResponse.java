package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class PackageItemResponse {
    private Long id;
    private String name;
    private BigDecimal extraCost;
    private Integer sortOrder;
}
