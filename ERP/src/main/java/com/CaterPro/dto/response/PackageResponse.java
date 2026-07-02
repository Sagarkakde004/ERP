package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class PackageResponse {
    private Long id;
    private String name;
    private BigDecimal baseRate;
    private Boolean isActive;
    private List<PackageSectionResponse> sections;
}
