package com.CaterPro.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "invoice_items")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
@ToString(exclude = "invoice")
@EqualsAndHashCode(exclude = "invoice")
public class InvoiceItem {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invoice_id", nullable = false)
    private com.CaterPro.entity.Invoice invoice;

    @Column(nullable = false, length = 500)
    private String description;

    @Builder.Default private BigDecimal quantity   = BigDecimal.ONE;
    @Column(length = 30) private String unit;
    @Builder.Default private BigDecimal rate       = BigDecimal.ZERO;
    @Column(name="tax_percent") @Builder.Default private BigDecimal taxPercent = BigDecimal.ZERO;
    @Builder.Default private BigDecimal amount     = BigDecimal.ZERO;
    @Column(name="sort_order") @Builder.Default private Integer sortOrder = 0;
}