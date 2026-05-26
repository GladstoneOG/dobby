package com.carolus.ticketing.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class TicketResponse {
    private UUID ticketId;
    private String ticketNumber;
    private String title;
    private String descriptionHtml;
    private UUID unitId;
    private String unitName;
    private UUID serviceId;
    private String serviceName;
    private UUID serviceDetailId;
    private String detailName;
    private UUID requesterUserId;
    private String requesterName;
    private String requesterEmail;
    private String status;
    private String priority;
    private String attachmentUrl;
    private LocalDateTime scheduledAt;
    private LocalDateTime deadlineAt;
    private LocalDateTime firstResponseAt;
    private LocalDateTime resolvedAt;
    private LocalDateTime closedAt;
    private LocalDateTime createdAt;
    private String guestToken; // Only visible to requester
}
