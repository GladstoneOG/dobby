package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CommentRepository extends JpaRepository<Comment, UUID> {
    List<Comment> findByTicketTicketIdOrderByCreatedAtAsc(UUID ticketId);
    List<Comment> findByTicketTicketIdAndVisibilityLevelInOrderByCreatedAtAsc(UUID ticketId, List<String> visibilityLevels);
}
