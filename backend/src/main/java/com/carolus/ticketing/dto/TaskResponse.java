package com.carolus.ticketing.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class TaskResponse {
    private UUID taskId;
    private UUID ticketId;
    private String ticketNumber;
    private UUID parentTaskId;
    private String title;
    private String description;
    private UUID assignedToUserId;
    private String assignedToName;
    private UUID assignedUnitId;
    private String assignedUnitName;
    private String status;
    private String priority;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private LocalDateTime dueAt;
    private UUID shiftId;
    private String shiftName;
    private String createdByName;
    private LocalDateTime createdAt;
}
