package com.carolus.ticketing.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class CommentResponse {
    private UUID commentId;
    private UUID ticketId;
    private UUID parentCommentId;
    private UUID authorUserId;
    private String authorName;
    private String authorEmail;
    private String contentHtml;
    private String visibilityLevel;
    private LocalDateTime createdAt;
}
