package com.carolus.ticketing.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "handovers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Handover {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "handover_id")
    private UUID handoverId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "task_id", nullable = false)
    private Task task;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "from_user_id", nullable = false)
    private User fromUser;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "to_user_id")
    private User toUser;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "target_shift_id", nullable = false)
    private Shift targetShift;

    @Column(name = "handover_note", nullable = false, columnDefinition = "TEXT")
    private String handoverNote;

    @Column(name = "handed_over_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime handedOverAt = LocalDateTime.now();

    @Column(name = "is_accepted", nullable = false)
    @Builder.Default
    private boolean isAccepted = false;
}
