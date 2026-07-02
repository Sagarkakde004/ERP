package com.CaterPro.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class SavePackageRequest {
    @NotNull
    private Long packageId;
    @NotNull
    private Long eventId;
    private Integer guestCount;
}
