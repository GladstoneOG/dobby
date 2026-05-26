package com.carolus.ticketing.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class HandoverResponse {
    private UUID handoverId;
    private UUID taskId;
    private String taskTitle;
    private String fromUserName;
    private String toUserName;
    private String targetShiftName;
    private String handoverNote;
    private LocalDateTime handedOverAt;
    private boolean isAccepted;
}
