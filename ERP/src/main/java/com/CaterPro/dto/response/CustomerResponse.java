package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class CustomerResponse {
    private Long id;
    private String name;
    private String phone;
    private String email;
    private String address;
    private String city;
    private String type;
    private String notes;
    private Integer totalEvents;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
