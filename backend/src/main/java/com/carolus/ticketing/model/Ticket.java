package com.carolus.ticketing.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "tickets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ticket {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "ticket_id")
    private UUID ticketId;

    @Column(name = "ticket_number", nullable = false, unique = true)
    private String ticketNumber;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "description_html", nullable = false, columnDefinition = "TEXT")
    private String descriptionHtml;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "unit_id", nullable = false)
    private Unit unit;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "service_id", nullable = false)
    private Service service;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "service_detail_id")
    private ServiceDetail serviceDetail;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "requester_user_id")
    private User requesterUser;

    @Column(name = "requester_name", nullable = false)
    private String requesterName;

    @Column(name = "requester_email", nullable = false)
    private String requesterEmail;

    @Column(name = "status", nullable = false)
    @Builder.Default
    private String status = "OPEN";

    @Column(name = "priority", nullable = false)
    @Builder.Default
    private String priority = "MEDIUM";

    @Column(name = "attachment_url")
    private String attachmentUrl;

    @Column(name = "scheduled_at")
    private LocalDateTime scheduledAt;

    @Column(name = "deadline_at")
    private LocalDateTime deadlineAt;

    @Column(name = "first_response_at")
    private LocalDateTime firstResponseAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "first_responder_id")
    private User firstResponder;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    @Column(name = "total_resolution_time")
    private Integer totalResolutionTime;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "guest_token")
    private String guestToken;
}
