package com.carolus.ticketing.controller;

import com.carolus.ticketing.dto.*;
import com.carolus.ticketing.service.TaskService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @PostMapping
    public ResponseEntity<TaskResponse> createTask(@RequestBody TaskRequest request) {
        TaskResponse response = taskService.createTask(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PutMapping("/{taskId}")
    public ResponseEntity<TaskResponse> updateTask(@PathVariable UUID taskId, @RequestBody TaskRequest request) {
        return ResponseEntity.ok(taskService.updateTask(taskId, request));
    }

    @GetMapping
    public ResponseEntity<List<TaskResponse>> getAllTasks(@RequestParam(value = "ticketId", required = false) UUID ticketId) {
        if (ticketId != null) {
            return ResponseEntity.ok(taskService.getTasksByTicket(ticketId));
        }
        return ResponseEntity.ok(taskService.getAllTasks());
    }

    // ==========================================
    // SHIFT HANDOVER
    // ==========================================
    @PostMapping("/handover")
    public ResponseEntity<HandoverResponse> initiateHandover(@RequestBody HandoverRequest request) {
        HandoverResponse response = taskService.initiateHandover(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @PutMapping("/handover/{handoverId}/accept")
    public ResponseEntity<HandoverResponse> acceptHandover(@PathVariable UUID handoverId) {
        return ResponseEntity.ok(taskService.acceptHandover(handoverId));
    }

    @GetMapping("/handover/pending")
    public ResponseEntity<List<HandoverResponse>> getPendingHandovers() {
        return ResponseEntity.ok(taskService.getMyPendingHandovers());
    }
}
