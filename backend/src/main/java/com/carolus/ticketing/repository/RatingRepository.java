package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.Rating;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface RatingRepository extends JpaRepository<Rating, UUID> {
    Optional<Rating> findByTicketTicketId(UUID ticketId);
}
