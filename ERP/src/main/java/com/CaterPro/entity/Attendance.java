package com.CaterPro.entity;
import com.CaterPro.entity.Staff;
import com.CaterPro.enums.AttendanceStatus;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity @Table(name="attendance",uniqueConstraints=@UniqueConstraint(columnNames={"staff_id","date"}))
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class Attendance {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="staff_id",nullable=false)
    private Staff staff;
    @Column(nullable=false) private LocalDate date;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20)
    private AttendanceStatus status;
    @Column(name="in_time") private LocalTime inTime;
    @Column(name="out_time") private LocalTime outTime;
    @Column(columnDefinition="TEXT") private String notes;
}