package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TicketRepository extends JpaRepository<Ticket, UUID> {
    Optional<Ticket> findByTicketNumber(String ticketNumber);
    Optional<Ticket> findByTicketNumberAndGuestToken(String ticketNumber, String guestToken);
    List<Ticket> findByRequesterUserUserId(UUID requesterUserId);
    List<Ticket> findByUnitUnitId(UUID unitId);
    
    @Query("SELECT COUNT(t) FROM Ticket t WHERE t.ticketNumber LIKE :prefix%")
    long countByTicketNumberStartingWith(@Param("prefix") String prefix);
}
