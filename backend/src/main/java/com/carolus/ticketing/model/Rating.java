package com.carolus.ticketing.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "ratings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Rating {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "rating_id")
    private UUID ratingId;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "ticket_id", nullable = false, unique = true)
    private Ticket ticket;

    @Column(name = "score", nullable = false)
    private int score; // 1-5

    @Column(name = "comment")
    private String comment;

    @Column(name = "rated_by_name", nullable = false)
    private String ratedByName;

    @Column(name = "rated_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime ratedAt = LocalDateTime.now();
}
