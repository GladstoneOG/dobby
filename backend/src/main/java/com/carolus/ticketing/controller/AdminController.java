package com.carolus.ticketing.controller;

import com.carolus.ticketing.dto.CreateUserRequest;
import com.carolus.ticketing.dto.RoleMenuAccessInput;
import com.carolus.ticketing.dto.SuccessResponse;
import com.carolus.ticketing.dto.UserResponse;
import com.carolus.ticketing.model.Menu;
import com.carolus.ticketing.model.Role;
import com.carolus.ticketing.model.Route;
import com.carolus.ticketing.repository.MenuRepository;
import com.carolus.ticketing.repository.RoleRepository;
import com.carolus.ticketing.repository.RouteRepository;
import com.carolus.ticketing.service.RoleService;
import com.carolus.ticketing.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final RoleService roleService;
    private final UserService userService;
    private final RoleRepository roleRepository;
    private final MenuRepository menuRepository;
    private final RouteRepository routeRepository;

    public AdminController(RoleService roleService,
                           UserService userService,
                           RoleRepository roleRepository,
                           MenuRepository menuRepository,
                           RouteRepository routeRepository) {
        this.roleService = roleService;
        this.userService = userService;
        this.roleRepository = roleRepository;
        this.menuRepository = menuRepository;
        this.routeRepository = routeRepository;
    }

    // ==========================================
    // USER CRUD
    // ==========================================
    @GetMapping("/users")
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @PostMapping("/users")
    public ResponseEntity<?> createUser(@RequestBody CreateUserRequest request) {
        try {
            UserResponse response = userService.createUser(request);
            return new ResponseEntity<>(response, HttpStatus.CREATED);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new SuccessResponse(false, e.getMessage()));
        }
    }

    @PutMapping("/users/{userId}")
    public ResponseEntity<?> updateUser(@PathVariable UUID userId, @RequestBody CreateUserRequest request) {
        try {
            UserResponse response = userService.updateUser(userId, request);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new SuccessResponse(false, e.getMessage()));
        }
    }

    @DeleteMapping("/users/{userId}")
    public ResponseEntity<SuccessResponse> deactivateUser(@PathVariable UUID userId) {
        try {
            userService.deactivateUser(userId);
            return ResponseEntity.ok(new SuccessResponse(true, "User deactivated successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new SuccessResponse(false, e.getMessage()));
        }
    }

    // ==========================================
    // METADATA FETCHING
    // ==========================================
    @GetMapping("/roles")
    public ResponseEntity<List<Role>> getAllRoles() {
        return ResponseEntity.ok(roleRepository.findAll());
    }

    @GetMapping("/menus")
    public ResponseEntity<List<Menu>> getAllMenus() {
        return ResponseEntity.ok(menuRepository.findAll());
    }

    @GetMapping("/routes")
    public ResponseEntity<List<Route>> getAllRoutes() {
        return ResponseEntity.ok(routeRepository.findAll());
    }

    // ==========================================
    // RBAC MATRIX
    // ==========================================
    @PutMapping("/roles/{roleId}/routes")
    public ResponseEntity<SuccessResponse> updateRoleRoutes(
            @PathVariable UUID roleId,
            @RequestBody Map<String, List<UUID>> request) {
        
        List<UUID> routeIds = request.get("routeIds");
        if (routeIds == null) {
            return ResponseEntity.badRequest().body(new SuccessResponse(false, "routeIds parameter is required"));
        }

        try {
            SuccessResponse response = roleService.updateRoleRoutes(roleId, routeIds);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new SuccessResponse(false, e.getMessage()));
        }
    }

    @PutMapping("/roles/{roleId}/menus")
    public ResponseEntity<SuccessResponse> updateRoleMenus(
            @PathVariable UUID roleId,
            @RequestBody List<RoleMenuAccessInput> menuInputs) {
        
        try {
            SuccessResponse response = roleService.updateRoleMenus(roleId, menuInputs);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new SuccessResponse(false, e.getMessage()));
        }
    }
}
