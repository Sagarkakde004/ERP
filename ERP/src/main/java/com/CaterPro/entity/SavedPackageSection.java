package com.CaterPro.entity;

import jakarta.persistence.*;
import lombok.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "saved_package_sections")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
@ToString(exclude = {"savedPackage","items"})
@EqualsAndHashCode(exclude = {"savedPackage","items"})
public class SavedPackageSection {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "saved_package_id", nullable = false)
    private SavedPackage savedPackage;

    @Column(length = 100)
    private String title;

    @Column(name = "sort_order")
    @Builder.Default
    private Integer sortOrder = 0;

    @OneToMany(mappedBy = "section", cascade = CascadeType.ALL,
            orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<SavedPackageItem> items = new ArrayList<>();
}