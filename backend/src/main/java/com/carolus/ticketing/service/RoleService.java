package com.carolus.ticketing.service;

import com.carolus.ticketing.dto.RoleMenuAccessInput;
import com.carolus.ticketing.dto.SuccessResponse;
import com.carolus.ticketing.model.*;
import com.carolus.ticketing.repository.*;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class RoleService {

    private final RoleRepository roleRepository;
    private final RouteRepository routeRepository;
    private final MenuRepository menuRepository;
    private final RoleMenuAccessRepository roleMenuAccessRepository;
    private final StringRedisTemplate redisTemplate;

    public RoleService(RoleRepository roleRepository,
                       RouteRepository routeRepository,
                       MenuRepository menuRepository,
                       RoleMenuAccessRepository roleMenuAccessRepository,
                       StringRedisTemplate redisTemplate) {
        this.roleRepository = roleRepository;
        this.routeRepository = routeRepository;
        this.menuRepository = menuRepository;
        this.roleMenuAccessRepository = roleMenuAccessRepository;
        this.redisTemplate = redisTemplate;
    }

    @Transactional
    public SuccessResponse updateRoleRoutes(UUID roleId, List<UUID> routeIds) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new RuntimeException("Role not found"));

        List<Route> routes = routeRepository.findAllById(routeIds);
        role.setRoutes(new HashSet<>(routes));
        roleRepository.save(role);

        // Cache Invalidation
        String cacheKey = "ticketing::rbac:role:" + role.getRoleCode() + ":routes";
        try {
            redisTemplate.delete(cacheKey);
        } catch (Exception e) {
            // Ignore Redis connection issue
        }

        return new SuccessResponse(true, "Routes for role '" + role.getRoleName() + "' updated successfully.");
    }

    @Transactional
    public SuccessResponse updateRoleMenus(UUID roleId, List<RoleMenuAccessInput> menuInputs) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new RuntimeException("Role not found"));

        // Delete old matrix configuration
        roleMenuAccessRepository.deleteByRoleRoleId(roleId);

        // Build new matrix
        List<RoleMenuAccess> accesses = new ArrayList<>();
        for (RoleMenuAccessInput input : menuInputs) {
            Menu menu = menuRepository.findById(input.getMenuId())
                    .orElseThrow(() -> new RuntimeException("Menu not found with ID: " + input.getMenuId()));

            RoleMenuAccess access = RoleMenuAccess.builder()
                    .role(role)
                    .menu(menu)
                    .canView(input.isCanView())
                    .canCreate(input.isCanCreate())
                    .canEdit(input.isCanEdit())
                    .canDelete(input.isCanDelete())
                    .canExport(input.isCanExport())
                    .build();
            accesses.add(access);
        }

        roleMenuAccessRepository.saveAll(accesses);

        return new SuccessResponse(true, "Menu access matrix for role '" + role.getRoleName() + "' updated successfully.");
    }
}
