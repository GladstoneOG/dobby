package com.carolus.ticketing.service;

import com.carolus.ticketing.dto.*;
import com.carolus.ticketing.model.*;
import com.carolus.ticketing.repository.*;
import org.jsoup.Jsoup;
import org.jsoup.safety.Safelist;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final CommentRepository commentRepository;
    private final UserRepository userRepository;
    private final UnitRepository unitRepository;
    private final ServiceRepository serviceRepository;
    private final ServiceDetailRepository serviceDetailRepository;
    private final TicketNumberGenerator ticketNumberGenerator;
    private final SLAService slaService;
    private final RatingRepository ratingRepository;

    public TicketService(TicketRepository ticketRepository,
                         CommentRepository commentRepository,
                         UserRepository userRepository,
                         UnitRepository unitRepository,
                         ServiceRepository serviceRepository,
                         ServiceDetailRepository serviceDetailRepository,
                         TicketNumberGenerator ticketNumberGenerator,
                         SLAService slaService,
                         RatingRepository ratingRepository) {
        this.ticketRepository = ticketRepository;
        this.commentRepository = commentRepository;
        this.userRepository = userRepository;
        this.unitRepository = unitRepository;
        this.serviceRepository = serviceRepository;
        this.serviceDetailRepository = serviceDetailRepository;
        this.ticketNumberGenerator = ticketNumberGenerator;
        this.slaService = slaService;
        this.ratingRepository = ratingRepository;
    }

    @Transactional
    public TicketResponse createTicket(CreateTicketRequest request, boolean isGuest) {
        // 1. Sanitasi input HTML dari WYSIWYG untuk mencegah XSS
        String safeHtml = Jsoup.clean(request.getDescriptionHtml(), Safelist.basicWithImages());

        Unit unit = unitRepository.findById(request.getUnitId())
                .orElseThrow(() -> new RuntimeException("Unit not found"));

        com.carolus.ticketing.model.Service service = serviceRepository.findById(request.getServiceId())
                .orElseThrow(() -> new RuntimeException("Service not found"));

        ServiceDetail serviceDetail = null;
        if (request.getServiceDetailId() != null) {
            serviceDetail = serviceDetailRepository.findById(request.getServiceDetailId())
                    .orElseThrow(() -> new RuntimeException("Service detail not found"));
        }

        String priority = request.getPriority() != null ? request.getPriority() : "MEDIUM";
        LocalDateTime createdAt = LocalDateTime.now();
        LocalDateTime deadlineAt = slaService.calculateSLA(unit.getUnitId(), service.getServiceId(), priority, createdAt);

        Ticket.TicketBuilder builder = Ticket.builder()
                .title(request.getTitle())
                .descriptionHtml(safeHtml)
                .unit(unit)
                .service(service)
                .serviceDetail(serviceDetail)
                .priority(priority)
                .attachmentUrl(request.getAttachmentUrl())
                .status("OPEN")
                .createdAt(createdAt)
                .deadlineAt(deadlineAt);

        // Generate nomor tiket terunik dan thread-safe
        builder.ticketNumber(ticketNumberGenerator.generateNextTicketNumber());

        if (isGuest) {
            builder.requesterName(request.getRequesterName());
            builder.requesterEmail(request.getRequesterEmail());
            builder.guestToken(UUID.randomUUID().toString()); // Secure Token untuk Guest
        } else {
            String currentUsername = SecurityContextHolder.getContext().getAuthentication().getName();
            User user = userRepository.findByUsername(currentUsername)
                    .orElseThrow(() -> new RuntimeException("Logged in user not found"));

            builder.requesterUser(user);
            builder.requesterName(user.getFullName());
            builder.requesterEmail(user.getEmail());
        }

        Ticket savedTicket = ticketRepository.save(builder.build());
        return convertToResponse(savedTicket);
    }

    @Transactional(readOnly = true)
    public List<TicketResponse> getMyTickets() {
        String currentUsername = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new RuntimeException("Logged in user not found"));

        // If staff/admin, they see tickets handled by their unit. If requester, they see their own
        boolean isStaffOrAdmin = user.getRoles().stream()
                .anyMatch(role -> Arrays.asList("ADMIN", "IT_STAFF", "SUPER_ADMIN").contains(role.getRoleCode()));

        if (isStaffOrAdmin) {
            if (user.getUnit() != null) {
                return ticketRepository.findByUnitUnitId(user.getUnit().getUnitId()).stream()
                        .map(this::convertToResponse)
                        .collect(Collectors.toList());
            } else {
                return ticketRepository.findAll().stream()
                        .map(this::convertToResponse)
                        .collect(Collectors.toList());
            }
        } else {
            return ticketRepository.findByRequesterUserUserId(user.getUserId()).stream()
                    .map(this::convertToResponse)
                    .collect(Collectors.toList());
        }
    }

    @Transactional(readOnly = true)
    public TicketResponse getTicketByNumberAndToken(String number, String token) {
        Ticket ticket = ticketRepository.findByTicketNumberAndGuestToken(number, token)
                .orElseThrow(() -> new RuntimeException("Ticket not found or access token invalid"));
        return convertToResponse(ticket);
    }

    @Transactional(readOnly = true)
    public TicketResponse getTicketById(UUID ticketId) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));
        return convertToResponse(ticket);
    }

    @Transactional
    public CommentResponse addComment(UUID ticketId, CommentRequest request, boolean isGuest) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));

        String safeHtml = Jsoup.clean(request.getContentHtml(), Safelist.basicWithImages());

        Comment.CommentBuilder builder = Comment.builder()
                .ticket(ticket)
                .contentHtml(safeHtml)
                .createdAt(LocalDateTime.now());

        if (isGuest) {
            if (ticket.getGuestToken() == null || !ticket.getGuestToken().equals(request.getGuestToken())) {
                throw new RuntimeException("Unauthorized: Guest token is invalid.");
            }
            builder.authorName(ticket.getRequesterName());
            builder.authorEmail(ticket.getRequesterEmail());
            builder.visibilityLevel("public"); // Guest only post public comments
        } else {
            String currentUsername = SecurityContextHolder.getContext().getAuthentication().getName();
            User user = userRepository.findByUsername(currentUsername)
                    .orElseThrow(() -> new RuntimeException("Logged in user not found"));

            builder.authorUser(user);
            builder.authorName(user.getFullName());
            builder.authorEmail(user.getEmail());
            builder.visibilityLevel(request.getVisibilityLevel() != null ? request.getVisibilityLevel() : "public");

            // Auto-update ticket status when staff first response or comment requests reply
            if (ticket.getStatus().equals("OPEN") && !user.getUserId().equals(ticket.getRequesterUser() != null ? ticket.getRequesterUser().getUserId() : null)) {
                ticket.setStatus("IN_PROGRESS");
                ticket.setFirstResponseAt(LocalDateTime.now());
                ticket.setFirstResponder(user);
                ticketRepository.save(ticket);
            }
        }

        Comment savedComment = commentRepository.save(builder.build());
        return convertCommentToResponse(savedComment);
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> getCommentsForTicket(UUID ticketId, boolean isGuest, String guestToken) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));

        if (isGuest) {
            if (ticket.getGuestToken() == null || !ticket.getGuestToken().equals(guestToken)) {
                throw new RuntimeException("Unauthorized: Guest token is invalid.");
            }
            // Guest can only see public comments
            return commentRepository.findByTicketTicketIdAndVisibilityLevelInOrderByCreatedAtAsc(
                    ticketId, Collections.singletonList("public")).stream()
                    .map(this::convertCommentToResponse)
                    .collect(Collectors.toList());
        }

        // Standard user or staff
        String currentUsername = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new RuntimeException("Logged in user not found"));

        boolean isStaffOrAdmin = user.getRoles().stream()
                .anyMatch(role -> Arrays.asList("ADMIN", "IT_STAFF", "SUPER_ADMIN", "VENDOR").contains(role.getRoleCode()));

        if (isStaffOrAdmin) {
            // Staff can see everything
            return commentRepository.findByTicketTicketIdOrderByCreatedAtAsc(ticketId).stream()
                    .map(this::convertCommentToResponse)
                    .collect(Collectors.toList());
        } else {
            // Requester can only see public comments
            return commentRepository.findByTicketTicketIdAndVisibilityLevelInOrderByCreatedAtAsc(
                    ticketId, Collections.singletonList("public")).stream()
                    .map(this::convertCommentToResponse)
                    .collect(Collectors.toList());
        }
    }

    @Transactional
    public TicketResponse updateTicketStatus(UUID ticketId, String status) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));

        ticket.setStatus(status);
        if (status.equals("RESOLVED")) {
            ticket.setResolvedAt(LocalDateTime.now());
        } else if (status.equals("CLOSED")) {
            ticket.setClosedAt(LocalDateTime.now());
        }

        Ticket savedTicket = ticketRepository.save(ticket);
        return convertToResponse(savedTicket);
    }

    private TicketResponse convertToResponse(Ticket ticket) {
        return TicketResponse.builder()
                .ticketId(ticket.getTicketId())
                .ticketNumber(ticket.getTicketNumber())
                .title(ticket.getTitle())
                .descriptionHtml(ticket.getDescriptionHtml())
                .unitId(ticket.getUnit().getUnitId())
                .unitName(ticket.getUnit().getUnitName())
                .serviceId(ticket.getService().getServiceId())
                .serviceName(ticket.getService().getServiceName())
                .serviceDetailId(ticket.getServiceDetail() != null ? ticket.getServiceDetail().getServiceDetailId() : null)
                .detailName(ticket.getServiceDetail() != null ? ticket.getServiceDetail().getDetailName() : null)
                .requesterUserId(ticket.getRequesterUser() != null ? ticket.getRequesterUser().getUserId() : null)
                .requesterName(ticket.getRequesterName())
                .requesterEmail(ticket.getRequesterEmail())
                .status(ticket.getStatus())
                .priority(ticket.getPriority())
                .attachmentUrl(ticket.getAttachmentUrl())
                .scheduledAt(ticket.getScheduledAt())
                .deadlineAt(ticket.getDeadlineAt())
                .firstResponseAt(ticket.getFirstResponseAt())
                .resolvedAt(ticket.getResolvedAt())
                .closedAt(ticket.getClosedAt())
                .createdAt(ticket.getCreatedAt())
                .guestToken(ticket.getGuestToken())
                .build();
    }
    private CommentResponse convertCommentToResponse(Comment comment) {
        return CommentResponse.builder()
                .commentId(comment.getCommentId())
                .ticketId(comment.getTicket().getTicketId())
                .parentCommentId(comment.getParentCommentId())
                .authorUserId(comment.getAuthorUser() != null ? comment.getAuthorUser().getUserId() : null)
                .authorName(comment.getAuthorName())
                .authorEmail(comment.getAuthorEmail())
                .contentHtml(comment.getContentHtml())
                .visibilityLevel(comment.getVisibilityLevel())
                .createdAt(comment.getCreatedAt())
                .build();
    }

    @Transactional
    public SuccessResponse submitRating(RatingRequest request) {
        Ticket ticket = ticketRepository.findById(request.getTicketId())
                .orElseThrow(() -> new RuntimeException("Ticket not found"));

        if (!"RESOLVED".equals(ticket.getStatus()) && !"CLOSED".equals(ticket.getStatus())) {
            throw new RuntimeException("Ticket is not resolved or closed yet.");
        }

        // Verify authorization
        if (ticket.getGuestToken() != null) {
            if (request.getGuestToken() == null || !ticket.getGuestToken().equals(request.getGuestToken())) {
                throw new RuntimeException("Unauthorized: Invalid guest token for this ticket.");
            }
        } else {
            // For registered users, they must be the requester or a superadmin
            org.springframework.security.core.Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal().toString())) {
                throw new RuntimeException("Unauthorized: Please log in to rate this ticket.");
            }
            String currentUsername = auth.getName();
            if (ticket.getRequesterUser() == null || !ticket.getRequesterUser().getUsername().equals(currentUsername)) {
                boolean isSuperAdmin = auth.getAuthorities().stream()
                        .anyMatch(a -> a.getAuthority().equals("ROLE_SUPER_ADMIN") || a.getAuthority().equals("SUPER_ADMIN"));
                if (!isSuperAdmin) {
                    throw new RuntimeException("Unauthorized: Only the requester can rate this ticket.");
                }
            }
        }

        // Verify uniqueness
        if (ratingRepository.findByTicketTicketId(request.getTicketId()).isPresent()) {
            throw new RuntimeException("Rating has already been submitted for this ticket.");
        }

        Rating rating = Rating.builder()
                .ticket(ticket)
                .score(request.getScore())
                .comment(request.getComment())
                .ratedByName(ticket.getRequesterName())
                .ratedAt(LocalDateTime.now())
                .build();

        ratingRepository.save(rating);

        // Auto close ticket
        ticket.setStatus("CLOSED");
        ticket.setClosedAt(LocalDateTime.now());
        
        // Calculate total resolution time in minutes
        if (ticket.getCreatedAt() != null) {
            long minutes = java.time.Duration.between(ticket.getCreatedAt(), ticket.getClosedAt()).toMinutes();
            ticket.setTotalResolutionTime((int) minutes);
        }
        
        ticketRepository.save(ticket);

        return new SuccessResponse(true, "Rating submitted successfully. Ticket is now CLOSED.");
    }
}
