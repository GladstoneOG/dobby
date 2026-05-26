package com.carolus.ticketing.security;

import com.carolus.ticketing.model.Role;
import com.carolus.ticketing.model.Route;
import com.carolus.ticketing.model.User;
import com.carolus.ticketing.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.data.redis.core.ListOperations;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.io.PrintWriter;
import java.io.StringWriter;
import java.util.*;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class DynamicRBACFilterTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private StringRedisTemplate redisTemplate;

    @Mock
    private ListOperations<String, String> listOperations;

    @Mock
    private HttpServletRequest request;

    @Mock
    private HttpServletResponse response;

    @Mock
    private FilterChain filterChain;

    @Mock
    private Authentication authentication;

    @Mock
    private SecurityContext securityContext;

    private DynamicRBACFilter rbacFilter;

    @BeforeEach
    void setUp() throws Exception {
        MockitoAnnotations.openMocks(this);
        rbacFilter = new DynamicRBACFilter(userRepository, redisTemplate);
        
        // Mock Security Context
        SecurityContextHolder.setContext(securityContext);
        
        // Setup default principal to prevent NullPointerException in Filter
        when(authentication.getPrincipal()).thenReturn("someUser");

        // Setup writer for HttpServletResponse error messages
        StringWriter stringWriter = new StringWriter();
        PrintWriter printWriter = new PrintWriter(stringWriter);
        when(response.getWriter()).thenReturn(printWriter);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void testPublicEndpoints_Bypass() throws Exception {
        when(request.getRequestURI()).thenReturn("/api/auth/login");
        when(request.getMethod()).thenReturn("POST");

        rbacFilter.doFilterInternal(request, response, filterChain);

        // Should bypass directly and call filterChain.doFilter without checking security or DB
        verify(filterChain).doFilter(request, response);
        verify(userRepository, never()).findByUsername(anyString());
    }

    @Test
    void testGuestRatingEndpoint_Bypass() throws Exception {
        when(request.getRequestURI()).thenReturn("/api/ratings");
        when(request.getMethod()).thenReturn("POST");

        rbacFilter.doFilterInternal(request, response, filterChain);

        // Should bypass as public ratings endpoint is in bypass list
        verify(filterChain).doFilter(request, response);
        verify(userRepository, never()).findByUsername(anyString());
    }

    @Test
    void testUnauthenticatedRequest_ReturnsUnauthorized() throws Exception {
        when(request.getRequestURI()).thenReturn("/api/tickets");
        when(request.getMethod()).thenReturn("GET");
        
        // Mock unauthenticated
        when(securityContext.getAuthentication()).thenReturn(null);

        rbacFilter.doFilterInternal(request, response, filterChain);

        // Should write 401 Unauthorized status
        verify(response).setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        verify(filterChain, never()).doFilter(request, response);
    }

    @Test
    void testSuperAdminRole_BypassAll() throws Exception {
        when(request.getRequestURI()).thenReturn("/api/admin/users");
        when(request.getMethod()).thenReturn("GET");

        // Authenticated as admin
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("admin");

        Role superAdminRole = Role.builder().roleCode("SUPER_ADMIN").isActive(true).build();
        User adminUser = User.builder()
                .username("admin")
                .roles(new HashSet<>(Collections.singletonList(superAdminRole)))
                .isActive(true)
                .build();

        when(userRepository.findByUsername("admin")).thenReturn(Optional.of(adminUser));

        rbacFilter.doFilterInternal(request, response, filterChain);

        // Super admin bypasses all checks
        verify(filterChain).doFilter(request, response);
        verify(response, never()).setStatus(anyInt());
    }

    @Test
    void testAuthorizedUser_MatchesRoute() throws Exception {
        when(request.getRequestURI()).thenReturn("/api/tickets/123e4567-e89b-12d3-a456-426614174000");
        when(request.getMethod()).thenReturn("GET");

        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("staff");

        Route viewTicketRoute = Route.builder()
                .routePath("/api/tickets/{id}")
                .httpMethod("GET")
                .isActive(true)
                .build();

        Role staffRole = Role.builder().roleCode("IT_STAFF").isActive(true).build();
        staffRole.setRoutes(new HashSet<>(Collections.singletonList(viewTicketRoute)));

        User staffUser = User.builder()
                .username("staff")
                .roles(new HashSet<>(Collections.singletonList(staffRole)))
                .isActive(true)
                .build();

        when(userRepository.findByUsername("staff")).thenReturn(Optional.of(staffUser));
        
        // Mock Redis cache miss to fallback to DB
        when(redisTemplate.opsForList()).thenReturn(listOperations);
        when(listOperations.range(anyString(), anyLong(), anyLong())).thenReturn(null);

        rbacFilter.doFilterInternal(request, response, filterChain);

        // Path matches regex pattern converted from /api/tickets/{id} -> permitted
        verify(filterChain).doFilter(request, response);
        verify(response, never()).setStatus(anyInt());
    }

    @Test
    void testUnauthorizedUser_Forbidden() throws Exception {
        when(request.getRequestURI()).thenReturn("/api/admin/users");
        when(request.getMethod()).thenReturn("POST");

        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("requester");

        // Requester has no routes matching POST /api/admin/users
        Role reqRole = Role.builder().roleCode("REQUESTER").isActive(true).build();
        reqRole.setRoutes(new HashSet<>());

        User reqUser = User.builder()
                .username("requester")
                .roles(new HashSet<>(Collections.singletonList(reqRole)))
                .isActive(true)
                .build();

        when(userRepository.findByUsername("requester")).thenReturn(Optional.of(reqUser));

        when(redisTemplate.opsForList()).thenReturn(listOperations);
        when(listOperations.range(anyString(), anyLong(), anyLong())).thenReturn(new ArrayList<>());

        rbacFilter.doFilterInternal(request, response, filterChain);

        // Should return 403 Forbidden
        verify(response).setStatus(HttpServletResponse.SC_FORBIDDEN);
        verify(filterChain, never()).doFilter(request, response);
    }
}
