package com.carolus.ticketing.security;

import com.carolus.ticketing.model.Role;
import com.carolus.ticketing.model.Route;
import com.carolus.ticketing.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.*;
import java.util.stream.Collectors;

public class DynamicRBACFilter extends OncePerRequestFilter {

    private final UserRepository userRepository;
    private final StringRedisTemplate redisTemplate;
    private final AntPathMatcher pathMatcher = new AntPathMatcher();

    // List of public endpoints that don't need RBAC check
    private final List<String> publicEndpoints = Arrays.asList(
            "/api/auth/**",
            "/v3/api-docs/**",
            "/swagger-ui/**",
            "/swagger-ui.html",
            "/api/guest/tickets/**",
            "/api/ratings/**"
    );

    public DynamicRBACFilter(UserRepository userRepository, StringRedisTemplate redisTemplate) {
        this.userRepository = userRepository;
        this.redisTemplate = redisTemplate;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        
        String requestURI = request.getRequestURI();
        String method = request.getMethod().toUpperCase();

        // 1. Skip check for public endpoints
        for (String pattern : publicEndpoints) {
            if (pathMatcher.match(pattern, requestURI)) {
                filterChain.doFilter(request, response);
                return;
            }
        }

        // 2. Get current authentication
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated() || "anonymousUser".equals(authentication.getPrincipal().toString())) {
            sendError(response, HttpServletResponse.SC_UNAUTHORIZED, "Unauthorized: Please log in.");
            return;
        }

        String username = authentication.getName();

        // 3. Load user roles (and routes)
        Optional<com.carolus.ticketing.model.User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isEmpty()) {
            sendError(response, HttpServletResponse.SC_UNAUTHORIZED, "Unauthorized: User not found.");
            return;
        }

        com.carolus.ticketing.model.User user = userOpt.get();
        
        // Super Admin gets a bypass
        boolean isSuperAdmin = user.getRoles().stream()
                .anyMatch(role -> "SUPER_ADMIN".equalsIgnoreCase(role.getRoleCode()));
        if (isSuperAdmin) {
            filterChain.doFilter(request, response);
            return;
        }

        // 4. Collect all allowed route definitions
        Set<String> allowedRoutes = new HashSet<>();
        for (Role role : user.getRoles()) {
            allowedRoutes.addAll(getRoutesForRole(role));
        }

        // 5. Match current request (Method + Path) against allowed routes
        boolean isAuthorized = false;
        for (String routeDef : allowedRoutes) {
            // routeDef is in format "METHOD:PATH_PATTERN" (e.g., "GET:/api/tickets/{id}")
            String[] parts = routeDef.split(":", 2);
            if (parts.length < 2) continue;

            String routeMethod = parts[0].toUpperCase();
            String routePattern = parts[1];

            if (routeMethod.equals(method) && matchPath(routePattern, requestURI)) {
                isAuthorized = true;
                break;
            }
        }

        if (isAuthorized) {
            filterChain.doFilter(request, response);
        } else {
            sendError(response, HttpServletResponse.SC_FORBIDDEN, "Forbidden: Insufficient permissions for this route.");
        }
    }

    private Set<String> getRoutesForRole(Role role) {
        String cacheKey = "ticketing::rbac:role:" + role.getRoleCode() + ":routes";
        
        // Try reading from Redis Cache
        Set<String> routes = null;
        try {
            List<String> cachedList = redisTemplate.opsForList().range(cacheKey, 0, -1);
            if (cachedList != null && !cachedList.isEmpty()) {
                routes = new HashSet<>(cachedList);
            }
        } catch (Exception e) {
            // fallback to DB if Redis fails
        }

        if (routes == null) {
            // Cache miss: Load from DB via role.getRoutes()
            routes = role.getRoutes().stream()
                    .filter(Route::isActive)
                    .map(r -> r.getHttpMethod().toUpperCase() + ":" + r.getRoutePath())
                    .collect(Collectors.toSet());

            // Write back to Redis
            try {
                if (!routes.isEmpty()) {
                    redisTemplate.delete(cacheKey);
                    redisTemplate.opsForList().rightPushAll(cacheKey, new ArrayList<>(routes));
                }
            } catch (Exception e) {
                // Ignore Redis write error
            }
        }

        return routes;
    }

    private boolean matchPath(String routePattern, String requestURI) {
        // Convert dynamic parameters (like {id} or :id) to regex
        // e.g. /api/tickets/{id} -> ^/api/tickets/[^/]+$
        // e.g. /api/tickets/:id -> ^/api/tickets/[^/]+$
        String regex = routePattern
                .replaceAll("\\{[^}]+\\}", "[^/]+")
                .replaceAll(":[^/]+", "[^/]+");
        
        // Ensure exact match
        if (!regex.startsWith("^")) {
            regex = "^" + regex;
        }
        if (!regex.endsWith("$")) {
            regex = regex + "$";
        }
        
        return requestURI.matches(regex);
    }

    private void sendError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.getWriter().write(String.format("{\"success\": false, \"message\": \"%s\"}", message));
    }
}
