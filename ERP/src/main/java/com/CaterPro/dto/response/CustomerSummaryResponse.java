package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CustomerSummaryResponse {
    private Long id;
    private String name;
    private String phone;
    private String city;
    private String type;
}
