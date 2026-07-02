package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class SavedPackageResponse {
    private Long id;
    private String pkgNo;
    private Long packageId;
    private String packageName;
    private Long eventId;
    private String eventName;
    private Long customerId;
    private String customerName;
    private BigDecimal perPlate;
    private Integer guestCount;
    private BigDecimal total;
    private Boolean isCustomized;
    private List<PackageSectionResponse> sections;
    private List<String> allMenuItems;
    private LocalDateTime createdAt;
}
