package com.carolus.ticketing.controller;

import com.carolus.ticketing.dto.*;
import com.carolus.ticketing.service.TicketService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/guest/tickets")
public class GuestTicketController {

    private final TicketService ticketService;

    public GuestTicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @PostMapping
    public ResponseEntity<TicketResponse> createGuestTicket(@RequestBody CreateTicketRequest request) {
        TicketResponse response = ticketService.createTicket(request, true);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping("/track")
    public ResponseEntity<TicketResponse> trackTicket(
            @RequestParam("number") String ticketNumber,
            @RequestParam("token") String guestToken) {
        try {
            TicketResponse response = ticketService.getTicketByNumberAndToken(ticketNumber, guestToken);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }

    @PostMapping("/{ticketId}/comments")
    public ResponseEntity<CommentResponse> addGuestComment(
            @PathVariable UUID ticketId,
            @RequestBody CommentRequest request) {
        if (request.getGuestToken() == null || request.getGuestToken().isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        CommentResponse response = ticketService.addComment(ticketId, request, true);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping("/{ticketId}/comments")
    public ResponseEntity<List<CommentResponse>> getGuestComments(
            @PathVariable UUID ticketId,
            @RequestParam("token") String guestToken) {
        if (guestToken == null || guestToken.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(ticketService.getCommentsForTicket(ticketId, true, guestToken));
    }
}
