package com.CaterPro.entity;


import com.CaterPro.entity.SavedPackageSection;
import jakarta.persistence.*;
        import lombok.*;

@Entity
@Table(name = "saved_package_items")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
@ToString(exclude = "section")
@EqualsAndHashCode(exclude = "section")
public class SavedPackageItem {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "section_id", nullable = false)
    private SavedPackageSection section;

    @Column(nullable = false, length = 200)
    private String name;
}