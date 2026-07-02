package com.CaterPro.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
public class CustomizePackageRequest {
    @NotNull
    private Long packageId;
    @NotNull
    private Long eventId;
    private Integer guestCount;
    private List<SectionCustomization> sections;
    private List<ExtraItem> extraItems;

    @Data
    public static class SectionCustomization {
        private String title;
        private List<ItemCustomization> items;
    }

    @Data
    public static class ItemCustomization {
        private String name;
        private Boolean included;
        private BigDecimal extraCost;
    }

    @Data
    public static class ExtraItem {
        private String name;
        private BigDecimal cost;
    }
}
