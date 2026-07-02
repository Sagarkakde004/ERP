package com.CaterPro.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalTime;

@Data
public class AttendanceRequest {
    @NotNull(message = "Staff ID is required")
    private Long staffId;
    @NotNull(message = "Date is required")
    private LocalDate date;
    @NotNull(message = "Status is required")
    private String status;
    private LocalTime inTime;
    private LocalTime outTime;
    private String notes;
}
