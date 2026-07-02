package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class PackageSectionResponse {
    private Long id;
    private String title;
    private Integer sortOrder;
    private List<PackageItemResponse> items;
}
