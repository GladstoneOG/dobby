package com.carolus.ticketing.dto;

import lombok.Data;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
public class TaskRequest {
    private UUID ticketId;
    private UUID parentTaskId;
    private String title;
    private String description;
    private UUID assignedToUserId;
    private UUID assignedUnitId;
    private String status;   // TODO, IN_PROGRESS, ON_HOLD, DONE, CANCELLED
    private String priority; // LOW, MEDIUM, HIGH, CRITICAL
    private LocalDateTime dueAt;
    private UUID shiftId;
}
