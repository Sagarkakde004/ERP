package com.CaterPro.entity;

import com.CaterPro.entity.Customer;
import com.CaterPro.entity.Event;
import com.CaterPro.enums.InvoiceStatus;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "invoices")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
@ToString(exclude = {"customer","event","items"})
@EqualsAndHashCode(exclude = {"customer","event","items"})
public class Invoice {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "inv_no", unique = true, nullable = false, length = 30)
    private String invNo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @Column(name = "quotation_id")
    private Long quotationId;

    private LocalDate date;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private InvoiceStatus status = InvoiceStatus.unpaid;

    @Builder.Default private BigDecimal discount        = BigDecimal.ZERO;
    @Builder.Default private BigDecimal subtotal        = BigDecimal.ZERO;
    @Builder.Default @Column(name="discount_amount") private BigDecimal discountAmount = BigDecimal.ZERO;
    @Builder.Default @Column(name="tax_amount")      private BigDecimal taxAmount      = BigDecimal.ZERO;
    @Builder.Default @Column(name="grand_total")     private BigDecimal grandTotal     = BigDecimal.ZERO;
    @Builder.Default @Column(name="paid_amount")     private BigDecimal paidAmount     = BigDecimal.ZERO;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at") private LocalDateTime createdAt;
    @Column(name = "updated_at") private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "invoice", cascade = CascadeType.ALL,
            orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("sortOrder ASC")
    @Builder.Default
    private List<com.CaterPro.entity.InvoiceItem> items = new ArrayList<>();

    @PrePersist  protected void onCreate() { createdAt = updatedAt = LocalDateTime.now(); }
    @PreUpdate   protected void onUpdate() { updatedAt = LocalDateTime.now(); }
}