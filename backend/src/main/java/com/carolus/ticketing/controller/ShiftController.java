package com.carolus.ticketing.controller;

import com.carolus.ticketing.model.Shift;
import com.carolus.ticketing.repository.ShiftRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/shifts")
public class ShiftController {

    private final ShiftRepository shiftRepository;

    public ShiftController(ShiftRepository shiftRepository) {
        this.shiftRepository = shiftRepository;
    }

    @GetMapping
    public ResponseEntity<List<Shift>> getShifts() {
        return ResponseEntity.ok(shiftRepository.findAll());
    }
}
