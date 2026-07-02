package com.CaterPro.entity;

import com.CaterPro.entity.Customer;
import com.CaterPro.entity.Event;
import com.CaterPro.entity.Quotation;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "quotation_items")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
@ToString(exclude = "quotation")
@EqualsAndHashCode(exclude = "quotation")
public class QuotationItem {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "quotation_id", nullable = false)
    private Quotation quotation;

    @Column(nullable = false, length = 500)
    private String description;

    @Builder.Default private BigDecimal quantity   = BigDecimal.ONE;
    @Column(length = 30)  private String unit;
    @Builder.Default private BigDecimal rate       = BigDecimal.ZERO;
    @Column(name="tax_percent") @Builder.Default private BigDecimal taxPercent = BigDecimal.ZERO;
    @Builder.Default private BigDecimal amount     = BigDecimal.ZERO;
    @Column(name="sort_order") @Builder.Default private Integer sortOrder = 0;

    @Column(name = "is_pkg")   @Builder.Default private Boolean isPkg    = false;
    @Column(name = "pkg_id")   private Long    pkgId;
    @Column(name = "pkg_name", length = 150) private String pkgName;
}
