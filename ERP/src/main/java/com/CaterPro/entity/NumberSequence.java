
package com.CaterPro.entity;
import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name="number_sequences")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class NumberSequence {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(unique=true,nullable=false,length=20) private String prefix;
    @Column(nullable=false) private Integer year;
    @Column(name="last_number",nullable=false) @Builder.Default private Integer lastNumber = 0;
}