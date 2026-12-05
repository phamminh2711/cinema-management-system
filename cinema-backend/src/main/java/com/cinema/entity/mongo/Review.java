package com.cinema.entity.mongo;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "reviews")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Review {

    @Id
    private String id;

    @Indexed
    private String movieId;

    private Long userId;

    private String userFullName;

    private Integer rating;

    private String comment;

    @Builder.Default
    private Boolean verifiedPurchase = true;

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}