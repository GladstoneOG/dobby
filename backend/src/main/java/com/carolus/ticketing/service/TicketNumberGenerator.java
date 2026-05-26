package com.carolus.ticketing.service;

import com.carolus.ticketing.repository.TicketRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

@Component
public class TicketNumberGenerator {

    private final TicketRepository ticketRepository;
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyyMMdd");

    public TicketNumberGenerator(TicketRepository ticketRepository) {
        this.ticketRepository = ticketRepository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public synchronized String generateNextTicketNumber() {
        String dateStr = LocalDate.now().format(DATE_FORMATTER);
        String prefix = "TKT-" + dateStr;
        
        long count = ticketRepository.countByTicketNumberStartingWith(prefix);
        long nextSequence = count + 1;
        
        return String.format("%s-%05d", prefix, nextSequence);
    }
}
