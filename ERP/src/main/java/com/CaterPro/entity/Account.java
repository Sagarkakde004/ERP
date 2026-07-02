package com.CaterPro.entity;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity @Table(name="accounts")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class Account {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false,length=20) private String type;
    @Column(nullable=false,length=100) private String category;
    @Column(nullable=false,columnDefinition="TEXT") private String description;
    @Column(nullable=false) private BigDecimal amount;
    @Column(nullable=false) private LocalDate date;
    @Column(length=100) private String reference;
    @Column(name="invoice_id") private Long invoiceId;
    @Column(name="event_id") private Long eventId;
    @Column(name="is_auto_created") @Builder.Default private Boolean isAutoCreated = false;
    @Column(name="created_at") private LocalDateTime createdAt;
    @PrePersist protected void onCreate() { createdAt = LocalDateTime.now(); }
}