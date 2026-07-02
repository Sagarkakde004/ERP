package com.CaterPro.entity;

import com.CaterPro.entity.PackageItem;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "package_sections")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@ToString(exclude = {"pkg","items"})
@EqualsAndHashCode(exclude = {"pkg","items"})
public class PackageSection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "package_id", nullable = false)
    private Package pkg;

    @Column(length = 100)
    private String title;

    @Column(name = "sort_order")
    @Builder.Default
    private Integer sortOrder = 0;

    @OneToMany(mappedBy = "section", cascade = CascadeType.ALL,
            orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("sortOrder ASC")
    @Builder.Default
    private List<PackageItem> items = new ArrayList<>();
}