package com.CaterPro.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class StaffRequest {
    @NotBlank(message = "Name is required")
    private String name;
    @NotBlank(message = "Phone is required")
    private String phone;
    private String email;
    @NotBlank(message = "Role is required")
    private String role;
    private String department;
    private BigDecimal salary;
    private LocalDate joinDate;
    private String status;
}
