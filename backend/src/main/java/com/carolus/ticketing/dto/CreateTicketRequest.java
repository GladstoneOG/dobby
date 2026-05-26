package com.carolus.ticketing.dto;

import lombok.Data;
import java.util.UUID;

@Data
public class CreateTicketRequest {
    private String title;
    private String descriptionHtml;
    private UUID unitId;
    private UUID serviceId;
    private UUID serviceDetailId;
    private String requesterName;  // For Guest
    private String requesterEmail; // For Guest
    private String priority;
    private String attachmentUrl;
}
