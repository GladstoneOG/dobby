package com.carolus.ticketing.dto;

import lombok.Data;
import java.util.UUID;

@Data
public class HandoverRequest {
    private UUID taskId;
    private UUID toUserId;
    private UUID targetShiftId;
    private String handoverNote;
}
