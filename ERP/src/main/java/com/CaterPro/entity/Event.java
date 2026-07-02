package com.CaterPro.entity;

import com.CaterPro.enums.EventStatus;
import com.CaterPro.enums.EventType;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "events")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
@ToString(exclude = "customer")
@EqualsAndHashCode(exclude = "customer")
public class Event {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private EventType type = EventType.Wedding;

    @Column(nullable = false)
    private LocalDate date;

    @Column(length = 200)
    private String venue;

    @Column(name = "guest_count")
    @Builder.Default
    private Integer guestCount = 0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private EventStatus status = EventStatus.pending;

    @Builder.Default private BigDecimal budget  = BigDecimal.ZERO;
    @Builder.Default private BigDecimal paid    = BigDecimal.ZERO;
    @Builder.Default private BigDecimal balance = BigDecimal.ZERO;

    @Column(name = "quotation_id")
    private Long quotationId;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at") private LocalDateTime createdAt;
    @Column(name = "updated_at") private LocalDateTime updatedAt;

    @PrePersist  protected void onCreate() { createdAt = updatedAt = LocalDateTime.now(); }
    @PreUpdate   protected void onUpdate() { updatedAt = LocalDateTime.now(); }
}