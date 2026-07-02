package com.CaterPro.entity;

import com.CaterPro.entity.PackageSection;
import jakarta.persistence.*;
        import lombok.*;
        import java.math.BigDecimal;

@Entity
@Table(name = "package_items")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@ToString(exclude = "section")
@EqualsAndHashCode(exclude = "section")
public class PackageItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "section_id", nullable = false)
    private PackageSection section;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(name = "extra_cost")
    @Builder.Default
    private BigDecimal extraCost = BigDecimal.ZERO;

    @Column(name = "sort_order")
    @Builder.Default
    private Integer sortOrder = 0;
}