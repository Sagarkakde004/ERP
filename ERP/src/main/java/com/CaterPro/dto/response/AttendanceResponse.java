package com.CaterPro.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalTime;

@Data
@Builder
public class AttendanceResponse {
    private Long id;
    private Long staffId;
    private String staffName;
    private String staffRole;
    private String staffDepartment;
    private LocalDate date;
    private String status;
    private LocalTime inTime;
    private LocalTime outTime;
    private String notes;
}
