package com.carolus.ticketing.controller;

import com.carolus.ticketing.model.Ticket;
import com.carolus.ticketing.repository.TicketRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final TicketRepository ticketRepository;

    public ReportController(TicketRepository ticketRepository) {
        this.ticketRepository = ticketRepository;
    }

    @GetMapping("/dashboard-stats")
    public ResponseEntity<?> getDashboardStats() {
        List<Ticket> tickets = ticketRepository.findAll();

        long total = tickets.size();
        long open = tickets.stream().filter(t -> "OPEN".equals(t.getStatus())).count();
        long inProgress = tickets.stream().filter(t -> "IN_PROGRESS".equals(t.getStatus())).count();
        long resolved = tickets.stream().filter(t -> "RESOLVED".equals(t.getStatus())).count();
        long closed = tickets.stream().filter(t -> "CLOSED".equals(t.getStatus())).count();

        // Calculate SLA compliance rate
        long completedTickets = tickets.stream()
                .filter(t -> "RESOLVED".equals(t.getStatus()) || "CLOSED".equals(t.getStatus()))
                .count();

        long compliantTickets = tickets.stream()
                .filter(t -> ("RESOLVED".equals(t.getStatus()) || "CLOSED".equals(t.getStatus())))
                .filter(t -> t.getDeadlineAt() == null || t.getResolvedAt() == null || t.getResolvedAt().isBefore(t.getDeadlineAt()))
                .count();

        double complianceRate = completedTickets > 0 ? (double) compliantTickets / completedTickets * 100 : 100.0;

        return ResponseEntity.ok(Map.of(
                "totalTickets", total,
                "openTickets", open,
                "inProgressTickets", inProgress,
                "resolvedTickets", resolved,
                "closedTickets", closed,
                "slaComplianceRate", String.format("%.1f%%", complianceRate)
        ));
    }
}
