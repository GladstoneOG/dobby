package com.carolus.ticketing.dto;

import lombok.Data;
import java.util.UUID;

@Data
public class RatingRequest {
    private UUID ticketId;
    private int score; // 1-5
    private String comment;
    private String guestToken; // Optional: If guest is rating
}
