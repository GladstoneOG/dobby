package com.carolus.ticketing.service;

import com.carolus.ticketing.model.*;
import com.carolus.ticketing.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UnitRepository unitRepository;
    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final RouteRepository routeRepository;
    private final MenuRepository menuRepository;
    private final RoleMenuAccessRepository roleMenuAccessRepository;
    private final ServiceRepository serviceRepository;
    private final ServiceDetailRepository serviceDetailRepository;
    private final ShiftRepository shiftRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UnitRepository unitRepository,
                           RoleRepository roleRepository,
                           UserRepository userRepository,
                           RouteRepository routeRepository,
                           MenuRepository menuRepository,
                           RoleMenuAccessRepository roleMenuAccessRepository,
                           ServiceRepository serviceRepository,
                           ServiceDetailRepository serviceDetailRepository,
                           ShiftRepository shiftRepository,
                           PasswordEncoder passwordEncoder) {
        this.unitRepository = unitRepository;
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.routeRepository = routeRepository;
        this.menuRepository = menuRepository;
        this.roleMenuAccessRepository = roleMenuAccessRepository;
        this.serviceRepository = serviceRepository;
        this.serviceDetailRepository = serviceDetailRepository;
        this.shiftRepository = shiftRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {
        if (roleRepository.count() > 0) {
            // Already initialized
            return;
        }

        // 1. Initial Units
        Unit itUnit = unitRepository.save(Unit.builder().unitName("Divisi IT & Digital").unitCode("IT").isActive(true).build());
        Unit pharmaUnit = unitRepository.save(Unit.builder().unitName("Instalasi Farmasi").unitCode("PHARMA").isActive(true).build());
        Unit igdUnit = unitRepository.save(Unit.builder().unitName("IGD & Emergency").unitCode("IGD").isActive(true).build());

        // 2. Initial Services
        com.carolus.ticketing.model.Service hwService = serviceRepository.save(com.carolus.ticketing.model.Service.builder().unit(itUnit).serviceName("Perbaikan Hardware").isActive(true).build());
        com.carolus.ticketing.model.Service netService = serviceRepository.save(com.carolus.ticketing.model.Service.builder().unit(itUnit).serviceName("Reset Password & Akun").isActive(true).build());

        // 3. Service Details
        serviceDetailRepository.save(ServiceDetail.builder().service(hwService).detailName("Monitor berkedip/mati").isActive(true).build());
        serviceDetailRepository.save(ServiceDetail.builder().service(hwService).detailName("Printer macet (Paper jam)").isActive(true).build());

        // 3.5. Shifts
        Shift shiftPagi = shiftRepository.save(Shift.builder().shiftName("Shift Pagi").startTime(LocalTime.of(7, 0)).endTime(LocalTime.of(14, 0)).isActive(true).build());
        Shift shiftSiang = shiftRepository.save(Shift.builder().shiftName("Shift Siang").startTime(LocalTime.of(14, 0)).endTime(LocalTime.of(21, 0)).isActive(true).build());
        Shift shiftMalam = shiftRepository.save(Shift.builder().shiftName("Shift Malam").startTime(LocalTime.of(21, 0)).endTime(LocalTime.of(7, 0)).isActive(true).build());

        // 4. Roles
        Role superAdminRole = roleRepository.save(Role.builder().roleName("Super Administrator").roleCode("SUPER_ADMIN").isActive(true).build());
        Role adminRole = roleRepository.save(Role.builder().roleName("Administrator").roleCode("ADMIN").isActive(true).build());
        Role itStaffRole = roleRepository.save(Role.builder().roleName("IT Staff Support").roleCode("IT_STAFF").isActive(true).build());
        Role requesterRole = roleRepository.save(Role.builder().roleName("Requester RS").roleCode("REQUESTER").isActive(true).build());
        Role vendorRole = roleRepository.save(Role.builder().roleName("Vendor Partner").roleCode("VENDOR").isActive(true).build());

        // 5. Default Route entries for Dynamic RBAC check
        Route ticketsGet = routeRepository.save(Route.builder().routePath("/api/tickets").httpMethod("GET").routeName("View My Tickets").module("tickets").isActive(true).build());
        Route ticketsPost = routeRepository.save(Route.builder().routePath("/api/tickets").httpMethod("POST").routeName("Create New Ticket").module("tickets").isActive(true).build());
        Route ticketsIdGet = routeRepository.save(Route.builder().routePath("/api/tickets/{id}").httpMethod("GET").routeName("View Ticket Detail").module("tickets").isActive(true).build());
        Route ticketsStatusPut = routeRepository.save(Route.builder().routePath("/api/tickets/{id}/status").httpMethod("PUT").routeName("Update Ticket Status").module("tickets").isActive(true).build());
        Route commentsPost = routeRepository.save(Route.builder().routePath("/api/tickets/{id}/comments").httpMethod("POST").routeName("Post Ticket Comment").module("tickets").isActive(true).build());
        Route commentsGet = routeRepository.save(Route.builder().routePath("/api/tickets/{id}/comments").httpMethod("GET").routeName("View Ticket Comments").module("tickets").isActive(true).build());

        // Task & Handover Routes
        Route tasksGet = routeRepository.save(Route.builder().routePath("/api/tasks").httpMethod("GET").routeName("View Tasks").module("tasks").isActive(true).build());
        Route tasksPost = routeRepository.save(Route.builder().routePath("/api/tasks").httpMethod("POST").routeName("Create Task").module("tasks").isActive(true).build());
        Route tasksPut = routeRepository.save(Route.builder().routePath("/api/tasks/{taskId}").httpMethod("PUT").routeName("Update Task").module("tasks").isActive(true).build());
        Route handoverPost = routeRepository.save(Route.builder().routePath("/api/tasks/handover").httpMethod("POST").routeName("Initiate Handover").module("tasks").isActive(true).build());
        Route handoverAccept = routeRepository.save(Route.builder().routePath("/api/tasks/handover/{handoverId}/accept").httpMethod("PUT").routeName("Accept Handover").module("tasks").isActive(true).build());
        Route handoverPending = routeRepository.save(Route.builder().routePath("/api/tasks/handover/pending").httpMethod("GET").routeName("List Pending Handovers").module("tasks").isActive(true).build());
        Route shiftsGet = routeRepository.save(Route.builder().routePath("/api/shifts").httpMethod("GET").routeName("List Shifts").module("shifts").isActive(true).build());
        Route dashboardStatsGet = routeRepository.save(Route.builder().routePath("/api/reports/dashboard-stats").httpMethod("GET").routeName("View Dashboard Stats").module("reports").isActive(true).build());

        Route adminUsersGet = routeRepository.save(Route.builder().routePath("/api/admin/users").httpMethod("GET").routeName("List All Users").module("admin").isActive(true).build());
        Route adminUsersPost = routeRepository.save(Route.builder().routePath("/api/admin/users").httpMethod("POST").routeName("Create New User").module("admin").isActive(true).build());
        Route adminUsersPut = routeRepository.save(Route.builder().routePath("/api/admin/users/{userId}").httpMethod("PUT").routeName("Update User Account").module("admin").isActive(true).build());
        Route adminUsersDelete = routeRepository.save(Route.builder().routePath("/api/admin/users/{userId}").httpMethod("DELETE").routeName("Deactivate User").module("admin").isActive(true).build());

        Route adminRolesGet = routeRepository.save(Route.builder().routePath("/api/admin/roles").httpMethod("GET").routeName("List Roles").module("admin").isActive(true).build());
        Route adminMenusGet = routeRepository.save(Route.builder().routePath("/api/admin/menus").httpMethod("GET").routeName("List Menus").module("admin").isActive(true).build());
        Route adminRoutesGet = routeRepository.save(Route.builder().routePath("/api/admin/routes").httpMethod("GET").routeName("List Routes").module("admin").isActive(true).build());
        Route rbacRoutesPut = routeRepository.save(Route.builder().routePath("/api/admin/roles/{roleId}/routes").httpMethod("PUT").routeName("Configure Role Routes").module("admin").isActive(true).build());
        Route rbacMenusPut = routeRepository.save(Route.builder().routePath("/api/admin/roles/{roleId}/menus").httpMethod("PUT").routeName("Configure Role Menus").module("admin").isActive(true).build());

        // 6. Assign Routes to IT Staff
        itStaffRole.setRoutes(new HashSet<>(Arrays.asList(
                ticketsGet, ticketsPost, ticketsIdGet, ticketsStatusPut, commentsPost, commentsGet,
                tasksGet, tasksPost, tasksPut, handoverPost, handoverAccept, handoverPending, shiftsGet,
                dashboardStatsGet
        )));
        roleRepository.save(itStaffRole);

        // Assign Routes to Requester
        requesterRole.setRoutes(new HashSet<>(Arrays.asList(ticketsGet, ticketsPost, ticketsIdGet, commentsPost, commentsGet, dashboardStatsGet)));
        roleRepository.save(requesterRole);

        // Assign all routes to Admin
        adminRole.setRoutes(new HashSet<>(Arrays.asList(
                ticketsGet, ticketsPost, ticketsIdGet, ticketsStatusPut, commentsPost, commentsGet,
                tasksGet, tasksPost, tasksPut, handoverPost, handoverAccept, handoverPending, shiftsGet,
                dashboardStatsGet,
                adminUsersGet, adminUsersPost, adminUsersPut, adminUsersDelete,
                adminRolesGet, adminMenusGet, adminRoutesGet, rbacRoutesPut, rbacMenusPut
        )));
        roleRepository.save(adminRole);

        // 7. Dynamic Menus
        Menu dashboardMenu = menuRepository.save(Menu.builder().menuName("Dashboard Utama").menuCode("DASHBOARD").menuUrl("/dashboard").icon("Home").orderIndex(1).isActive(true).isVisible(true).build());
        Menu ticketsMenu = menuRepository.save(Menu.builder().menuName("Tiket Pengaduan").menuCode("TICKETS").menuUrl("/dashboard/tickets").icon("Ticket").orderIndex(2).isActive(true).isVisible(true).build());
        Menu usersMenu = menuRepository.save(Menu.builder().menuName("Kelola User").menuCode("USERS").menuUrl("/dashboard/admin/users").icon("Users").orderIndex(3).isActive(true).isVisible(true).build());
        Menu rbacMenu = menuRepository.save(Menu.builder().menuName("Matriks Akses RBAC").menuCode("RBAC").menuUrl("/dashboard/admin/rbac").icon("Shield").orderIndex(4).isActive(true).isVisible(true).build());
        Menu reportsMenu = menuRepository.save(Menu.builder().menuName("Laporan & SLA KPI").menuCode("REPORTS").menuUrl("/dashboard/reports").icon("BarChart").orderIndex(5).isActive(true).isVisible(true).build());

        // 8. Dynamic Menu Access Matrix entries
        // IT Staff gets Dashboard, Tickets, and Reports
        roleMenuAccessRepository.save(RoleMenuAccess.builder().role(itStaffRole).menu(dashboardMenu).canView(true).build());
        roleMenuAccessRepository.save(RoleMenuAccess.builder().role(itStaffRole).menu(ticketsMenu).canView(true).canCreate(true).canEdit(true).build());
        roleMenuAccessRepository.save(RoleMenuAccess.builder().role(itStaffRole).menu(reportsMenu).canView(true).build());

        // Requester gets Dashboard & Tickets
        roleMenuAccessRepository.save(RoleMenuAccess.builder().role(requesterRole).menu(dashboardMenu).canView(true).build());
        roleMenuAccessRepository.save(RoleMenuAccess.builder().role(requesterRole).menu(ticketsMenu).canView(true).canCreate(true).build());

        // Admin gets everything
        roleMenuAccessRepository.save(RoleMenuAccess.builder().role(adminRole).menu(dashboardMenu).canView(true).build());
        roleMenuAccessRepository.save(RoleMenuAccess.builder().role(adminRole).menu(ticketsMenu).canView(true).canCreate(true).canEdit(true).canDelete(true).canExport(true).build());
        roleMenuAccessRepository.save(RoleMenuAccess.builder().role(adminRole).menu(usersMenu).canView(true).canCreate(true).canEdit(true).canDelete(true).build());
        roleMenuAccessRepository.save(RoleMenuAccess.builder().role(adminRole).menu(rbacMenu).canView(true).canCreate(true).canEdit(true).build());
        roleMenuAccessRepository.save(RoleMenuAccess.builder().role(adminRole).menu(reportsMenu).canView(true).build());

        // 9. Initial Default Users (Bcrypt hash for password "carolus123")
        String defaultHashedPassword = passwordEncoder.encode("carolus123");

        userRepository.save(User.builder()
                .username("admin")
                .email("admin@carolus.or.id")
                .fullName("Admin Carolus Utama")
                .passwordHash(defaultHashedPassword)
                .unit(itUnit)
                .roles(new HashSet<>(Arrays.asList(adminRole, superAdminRole)))
                .isActive(true)
                .isVerified(true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build());

        userRepository.save(User.builder()
                .username("staff")
                .email("staff@carolus.or.id")
                .fullName("Staff IT Helpdesk")
                .passwordHash(defaultHashedPassword)
                .unit(itUnit)
                .roles(new HashSet<>(Collections.singletonList(itStaffRole)))
                .isActive(true)
                .isVerified(true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build());

        userRepository.save(User.builder()
                .username("requester")
                .email("requester@carolus.or.id")
                .fullName("Suster Maria (Farmasi)")
                .passwordHash(defaultHashedPassword)
                .unit(pharmaUnit)
                .roles(new HashSet<>(Collections.singletonList(requesterRole)))
                .isActive(true)
                .isVerified(true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build());
    }
}
