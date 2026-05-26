package com.carolus.ticketing.dto;

import lombok.Data;
import java.util.UUID;

@Data
public class CommentRequest {
    private String contentHtml;
    private UUID parentCommentId;
    private String visibilityLevel; // public, internal, vendor_share
    private String guestToken; // If guest is commenting
}
