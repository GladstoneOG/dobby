package com.carolus.ticketing.service;

import com.carolus.ticketing.dto.*;
import com.carolus.ticketing.model.*;
import com.carolus.ticketing.repository.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final HandoverRepository handoverRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final UnitRepository unitRepository;
    private final ShiftRepository shiftRepository;

    public TaskService(TaskRepository taskRepository,
                       HandoverRepository handoverRepository,
                       TicketRepository ticketRepository,
                       UserRepository userRepository,
                       UnitRepository unitRepository,
                       ShiftRepository shiftRepository) {
        this.taskRepository = taskRepository;
        this.handoverRepository = handoverRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.unitRepository = unitRepository;
        this.shiftRepository = shiftRepository;
    }

    @Transactional
    public TaskResponse createTask(TaskRequest request) {
        Ticket ticket = ticketRepository.findById(request.getTicketId())
                .orElseThrow(() -> new RuntimeException("Ticket not found"));

        String currentUsername = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new RuntimeException("Logged in user not found"));

        User assignedTo = null;
        if (request.getAssignedToUserId() != null) {
            assignedTo = userRepository.findById(request.getAssignedToUserId())
                    .orElseThrow(() -> new RuntimeException("Assigned user not found"));
        }

        Unit assignedUnit = null;
        if (request.getAssignedUnitId() != null) {
            assignedUnit = unitRepository.findById(request.getAssignedUnitId())
                    .orElseThrow(() -> new RuntimeException("Assigned unit not found"));
        }

        Shift shift = null;
        if (request.getShiftId() != null) {
            shift = shiftRepository.findById(request.getShiftId())
                    .orElseThrow(() -> new RuntimeException("Shift not found"));
        }

        Task task = Task.builder()
                .ticket(ticket)
                .parentTaskId(request.getParentTaskId())
                .title(request.getTitle())
                .description(request.getDescription())
                .assignedTo(assignedTo)
                .assignedUnit(assignedUnit)
                .status(request.getStatus() != null ? request.getStatus() : "TODO")
                .priority(request.getPriority() != null ? request.getPriority() : "MEDIUM")
                .dueAt(request.getDueAt())
                .shift(shift)
                .createdBy(currentUser)
                .createdAt(LocalDateTime.now())
                .build();

        if ("IN_PROGRESS".equals(task.getStatus())) {
            task.setStartedAt(LocalDateTime.now());
        } else if ("DONE".equals(task.getStatus())) {
            task.setCompletedAt(LocalDateTime.now());
        }

        return convertToResponse(taskRepository.save(task));
    }

    @Transactional
    public TaskResponse updateTask(UUID taskId, TaskRequest request) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new RuntimeException("Task not found"));

        if (request.getTitle() != null) task.setTitle(request.getTitle());
        if (request.getDescription() != null) task.setDescription(request.getDescription());
        if (request.getDueAt() != null) task.setDueAt(request.getDueAt());

        if (request.getAssignedToUserId() != null) {
            User assignedTo = userRepository.findById(request.getAssignedToUserId())
                    .orElseThrow(() -> new RuntimeException("Assigned user not found"));
            task.setAssignedTo(assignedTo);
        }

        if (request.getAssignedUnitId() != null) {
            Unit assignedUnit = unitRepository.findById(request.getAssignedUnitId())
                    .orElseThrow(() -> new RuntimeException("Assigned unit not found"));
            task.setAssignedUnit(assignedUnit);
        }

        if (request.getShiftId() != null) {
            Shift shift = shiftRepository.findById(request.getShiftId())
                    .orElseThrow(() -> new RuntimeException("Shift not found"));
            task.setShift(shift);
        }

        if (request.getStatus() != null && !request.getStatus().equals(task.getStatus())) {
            String newStatus = request.getStatus();
            task.setStatus(newStatus);
            if ("IN_PROGRESS".equals(newStatus)) {
                if (task.getStartedAt() == null) {
                    task.setStartedAt(LocalDateTime.now());
                }
            } else if ("DONE".equals(newStatus)) {
                task.setCompletedAt(LocalDateTime.now());
            }
        }

        return convertToResponse(taskRepository.save(task));
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksByTicket(UUID ticketId) {
        return taskRepository.findByTicketTicketId(ticketId).stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getAllTasks() {
        return taskRepository.findAll().stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    // ==========================================
    // SHIFT HANDOVER
    // ==========================================
    @Transactional
    public HandoverResponse initiateHandover(HandoverRequest request) {
        Task task = taskRepository.findById(request.getTaskId())
                .orElseThrow(() -> new RuntimeException("Task not found"));

        String currentUsername = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new RuntimeException("Logged in user not found"));

        User targetUser = null;
        if (request.getToUserId() != null) {
            targetUser = userRepository.findById(request.getToUserId())
                    .orElseThrow(() -> new RuntimeException("Target user not found"));
        }

        Shift targetShift = shiftRepository.findById(request.getTargetShiftId())
                .orElseThrow(() -> new RuntimeException("Target shift not found"));

        Handover handover = Handover.builder()
                .task(task)
                .fromUser(currentUser)
                .toUser(targetUser)
                .targetShift(targetShift)
                .handoverNote(request.getHandoverNote())
                .handedOverAt(LocalDateTime.now())
                .isAccepted(false)
                .build();

        // Put the task ON_HOLD temporarily during handover process
        task.setStatus("ON_HOLD");
        taskRepository.save(task);

        return convertHandoverToResponse(handoverRepository.save(handover));
    }

    @Transactional
    public HandoverResponse acceptHandover(UUID handoverId) {
        Handover handover = handoverRepository.findById(handoverId)
                .orElseThrow(() -> new RuntimeException("Handover record not found"));

        if (handover.isAccepted()) {
            throw new RuntimeException("Handover has already been accepted.");
        }

        String currentUsername = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new RuntimeException("Logged in user not found"));

        handover.setAccepted(true);
        handover.setToUser(currentUser);

        // Update the task ownership and status
        Task task = handover.getTask();
        task.setAssignedTo(currentUser);
        task.setShift(handover.getTargetShift());
        task.setStatus("IN_PROGRESS");
        if (task.getStartedAt() == null) {
            task.setStartedAt(LocalDateTime.now());
        }
        taskRepository.save(task);

        return convertHandoverToResponse(handoverRepository.save(handover));
    }

    @Transactional(readOnly = true)
    public List<HandoverResponse> getMyPendingHandovers() {
        String currentUsername = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new RuntimeException("Logged in user not found"));

        return handoverRepository.findByToUserUserIdAndIsAccepted(currentUser.getUserId(), false).stream()
                .map(this::convertHandoverToResponse)
                .collect(Collectors.toList());
    }

    private TaskResponse convertToResponse(Task task) {
        return TaskResponse.builder()
                .taskId(task.getTaskId())
                .ticketId(task.getTicket().getTicketId())
                .ticketNumber(task.getTicket().getTicketNumber())
                .parentTaskId(task.getParentTaskId())
                .title(task.getTitle())
                .description(task.getDescription())
                .assignedToUserId(task.getAssignedTo() != null ? task.getAssignedTo().getUserId() : null)
                .assignedToName(task.getAssignedTo() != null ? task.getAssignedTo().getFullName() : null)
                .assignedUnitId(task.getAssignedUnit() != null ? task.getAssignedUnit().getUnitId() : null)
                .assignedUnitName(task.getAssignedUnit() != null ? task.getAssignedUnit().getUnitName() : null)
                .status(task.getStatus())
                .priority(task.getPriority())
                .startedAt(task.getStartedAt())
                .completedAt(task.getCompletedAt())
                .dueAt(task.getDueAt())
                .shiftId(task.getShift() != null ? task.getShift().getShiftId() : null)
                .shiftName(task.getShift() != null ? task.getShift().getShiftName() : null)
                .createdByName(task.getCreatedBy().getFullName())
                .createdAt(task.getCreatedAt())
                .build();
    }

    private HandoverResponse convertHandoverToResponse(Handover handover) {
        return HandoverResponse.builder()
                .handoverId(handover.getHandoverId())
                .taskId(handover.getTask().getTaskId())
                .taskTitle(handover.getTask().getTitle())
                .fromUserName(handover.getFromUser().getFullName())
                .toUserName(handover.getToUser() != null ? handover.getToUser().getFullName() : null)
                .targetShiftName(handover.getTargetShift().getShiftName())
                .handoverNote(handover.getHandoverNote())
                .handedOverAt(handover.getHandedOverAt())
                .isAccepted(handover.isAccepted())
                .build();
    }
}
