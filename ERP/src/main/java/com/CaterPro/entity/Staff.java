package com.CaterPro.entity;
import com.CaterPro.enums.Department;
import com.CaterPro.enums.StaffStatus;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity @Table(name="staff")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class Staff {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false,length=100) private String name;
    @Column(nullable=false,length=15) private String phone;
    @Column(length=100) private String email;
    @Column(nullable=false,length=100) private String role;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=30) @Builder.Default
    private Department department = Department.Kitchen;
    @Builder.Default private BigDecimal salary = BigDecimal.ZERO;
    @Column(name="join_date") private LocalDate joinDate;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) @Builder.Default
    private StaffStatus status = StaffStatus.active;
    @Column(name="created_at") private LocalDateTime createdAt;
    @Column(name="updated_at") private LocalDateTime updatedAt;
    @PrePersist protected void onCreate() { createdAt = updatedAt = LocalDateTime.now(); }
    @PreUpdate  protected void onUpdate() { updatedAt = LocalDateTime.now(); }
}
