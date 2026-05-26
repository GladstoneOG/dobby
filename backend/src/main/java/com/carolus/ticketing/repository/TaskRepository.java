package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface TaskRepository extends JpaRepository<Task, UUID> {
    List<Task> findByTicketTicketId(UUID ticketId);
    List<Task> findByAssignedToUserId(UUID assignedToUserId);
}
