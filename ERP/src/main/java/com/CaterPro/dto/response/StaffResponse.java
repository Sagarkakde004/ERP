package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
public class StaffResponse {
    private Long id;
    private String name;
    private String phone;
    private String email;
    private String role;
    private String department;
    private BigDecimal salary;
    private LocalDate joinDate;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
