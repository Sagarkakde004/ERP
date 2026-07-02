package com.CaterPro.dto.request;

import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
public class BulkAttendanceRequest {
    private LocalDate date;
    private String status;
    private List<Long> staffIds; // empty = all active staff
}
