package com.carolus.ticketing.controller;

import com.carolus.ticketing.dto.RatingRequest;
import com.carolus.ticketing.dto.SuccessResponse;
import com.carolus.ticketing.service.TicketService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ratings")
public class RatingController {

    private final TicketService ticketService;

    public RatingController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @PostMapping
    public ResponseEntity<SuccessResponse> submitRating(@RequestBody RatingRequest request) {
        try {
            SuccessResponse response = ticketService.submitRating(request);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new SuccessResponse(false, e.getMessage()));
        }
    }
}
