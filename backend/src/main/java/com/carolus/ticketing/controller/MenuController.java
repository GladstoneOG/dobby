package com.carolus.ticketing.controller;

import com.carolus.ticketing.model.Menu;
import com.carolus.ticketing.model.Role;
import com.carolus.ticketing.model.RoleMenuAccess;
import com.carolus.ticketing.model.User;
import com.carolus.ticketing.repository.RoleMenuAccessRepository;
import com.carolus.ticketing.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/menus")
public class MenuController {

    private final UserRepository userRepository;
    private final RoleMenuAccessRepository roleMenuAccessRepository;

    public MenuController(UserRepository userRepository, RoleMenuAccessRepository roleMenuAccessRepository) {
        this.userRepository = userRepository;
        this.roleMenuAccessRepository = roleMenuAccessRepository;
    }

    @GetMapping("/me")
    public ResponseEntity<List<Menu>> getMyMenus() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null) {
            return ResponseEntity.status(401).build();
        }

        String username = authentication.getName();
        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(401).build();
        }

        User user = userOpt.get();
        Set<Menu> allowedMenus = new HashSet<>();

        for (Role role : user.getRoles()) {
            List<RoleMenuAccess> accesses = roleMenuAccessRepository.findByRoleRoleId(role.getRoleId());
            for (RoleMenuAccess access : accesses) {
                if (access.isCanView() && access.getMenu().isActive()) {
                    allowedMenus.add(access.getMenu());
                }
            }
        }

        List<Menu> sortedMenus = allowedMenus.stream()
                .sorted(Comparator.comparingInt(Menu::getOrderIndex))
                .collect(Collectors.toList());

        return ResponseEntity.ok(sortedMenus);
    }
}
