package com.CaterPro.entity;

import jakarta.persistence.*;
        import lombok.*;
        import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "saved_packages")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
@ToString(exclude = {"event","customer","sections"})
@EqualsAndHashCode(exclude = {"event","customer","sections"})
public class SavedPackage {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "pkg_no", unique = true, length = 20)
    private String pkgNo;

    @Column(name = "package_id")
    private Long packageId;

    @Column(name = "package_name", nullable = false, length = 150)
    private String packageName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @Column(name = "per_plate", nullable = false)
    private BigDecimal perPlate;

    @Column(name = "guest_count")
    @Builder.Default
    private Integer guestCount = 0;

    @Column(nullable = false)
    @Builder.Default
    private BigDecimal total = BigDecimal.ZERO;

    @Column(name = "is_customized")
    @Builder.Default
    private Boolean isCustomized = false;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @OneToMany(mappedBy = "savedPackage", cascade = CascadeType.ALL,
            orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("sortOrder ASC")
    @Builder.Default
    private List<SavedPackageSection> sections = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}