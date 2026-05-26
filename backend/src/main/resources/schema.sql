-- Drop tables if they exist (for easy re-running/testing)
DROP TABLE IF EXISTS holidays CASCADE;
DROP TABLE IF EXISTS business_hours CASCADE;
DROP TABLE IF EXISTS ratings CASCADE;
DROP TABLE IF EXISTS escalations CASCADE;
DROP TABLE IF EXISTS handovers CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS shifts CASCADE;
DROP TABLE IF EXISTS comments CASCADE;
DROP TABLE IF EXISTS tickets CASCADE;
DROP TABLE IF EXISTS sla_configs CASCADE;
DROP TABLE IF EXISTS service_details CASCADE;
DROP TABLE IF EXISTS services CASCADE;
DROP TABLE IF EXISTS role_route_access CASCADE;
DROP TABLE IF EXISTS routes CASCADE;
DROP TABLE IF EXISTS role_menu_access CASCADE;
DROP TABLE IF EXISTS menus CASCADE;
DROP TABLE IF EXISTS user_roles CASCADE;
DROP TABLE IF EXISTS roles CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS units CASCADE;

-- 1. UNITS TABLE
CREATE TABLE units (
    unit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    unit_name VARCHAR(100) NOT NULL,
    unit_code VARCHAR(50) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 2. USERS TABLE
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    password_hash TEXT NOT NULL,
    phone VARCHAR(20),
    unit_id UUID REFERENCES units(unit_id) ON DELETE SET NULL,
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    last_login_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. ROLES TABLE
CREATE TABLE roles (
    role_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_name VARCHAR(100) NOT NULL UNIQUE,
    role_code VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. USER_ROLES JUNCTION TABLE
CREATE TABLE user_roles (
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(role_id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

-- 5. MENUS TABLE
CREATE TABLE menus (
    menu_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id UUID REFERENCES menus(menu_id) ON DELETE SET NULL,
    menu_name VARCHAR(100) NOT NULL,
    menu_code VARCHAR(100) NOT NULL UNIQUE,
    menu_url VARCHAR(255),
    icon VARCHAR(100),
    order_index INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_visible BOOLEAN NOT NULL DEFAULT TRUE
);

-- 6. ROLE_MENU_ACCESS MATRIX TABLE
CREATE TABLE role_menu_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID NOT NULL REFERENCES roles(role_id) ON DELETE CASCADE,
    menu_id UUID NOT NULL REFERENCES menus(menu_id) ON DELETE CASCADE,
    can_view BOOLEAN NOT NULL DEFAULT FALSE,
    can_create BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit BOOLEAN NOT NULL DEFAULT FALSE,
    can_delete BOOLEAN NOT NULL DEFAULT FALSE,
    can_export BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (role_id, menu_id)
);

-- 7. ROUTES TABLE (Dynamic API Endpoints)
CREATE TABLE routes (
    route_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    route_path VARCHAR(255) NOT NULL,
    http_method VARCHAR(10) NOT NULL,
    route_name VARCHAR(150) NOT NULL,
    module VARCHAR(100) NOT NULL,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    description TEXT,
    UNIQUE (route_path, http_method)
);

-- 8. ROLE_ROUTE_ACCESS MATRIX TABLE
CREATE TABLE role_route_access (
    role_id UUID NOT NULL REFERENCES roles(role_id) ON DELETE CASCADE,
    route_id UUID NOT NULL REFERENCES routes(route_id) ON DELETE CASCADE,
    granted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    granted_by UUID REFERENCES users(user_id) ON DELETE SET NULL,
    PRIMARY KEY (role_id, route_id)
);

-- 9. SERVICES TABLE
CREATE TABLE services (
    service_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    unit_id UUID NOT NULL REFERENCES units(unit_id) ON DELETE CASCADE,
    service_name VARCHAR(150) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 10. SERVICE_DETAILS TABLE
CREATE TABLE service_details (
    service_detail_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID NOT NULL REFERENCES services(service_id) ON DELETE CASCADE,
    detail_name VARCHAR(150) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 11. SLA_CONFIGS TABLE
CREATE TABLE sla_configs (
    sla_config_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    unit_id UUID NOT NULL REFERENCES units(unit_id) ON DELETE CASCADE,
    service_id UUID REFERENCES services(service_id) ON DELETE CASCADE,
    priority VARCHAR(20) NOT NULL CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    response_time_target_minutes INTEGER NOT NULL,
    resolution_time_target_minutes INTEGER NOT NULL,
    is_24_7 BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (unit_id, service_id, priority)
);

-- 12. SHIFTS TABLE
CREATE TABLE shifts (
    shift_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shift_name VARCHAR(50) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 13. TICKETS TABLE
CREATE TABLE tickets (
    ticket_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_number VARCHAR(30) NOT NULL UNIQUE,
    title VARCHAR(300) NOT NULL,
    description_html TEXT NOT NULL,
    unit_id UUID NOT NULL REFERENCES units(unit_id),
    service_id UUID NOT NULL REFERENCES services(service_id),
    service_detail_id UUID REFERENCES service_details(service_detail_id) ON DELETE SET NULL,
    requester_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    requester_name VARCHAR(200) NOT NULL,
    requester_email VARCHAR(255) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'WAITING_REPLY', 'ESCALATED', 'RESOLVED', 'CLOSED', 'CANCELLED')),
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    attachment_url TEXT,
    scheduled_at TIMESTAMP,
    deadline_at TIMESTAMP,
    first_response_at TIMESTAMP,
    first_responder_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    resolved_at TIMESTAMP,
    closed_at TIMESTAMP,
    total_resolution_time INTEGER, -- stored in minutes
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    guest_token VARCHAR(100)
);

-- 14. COMMENTS TABLE
CREATE TABLE comments (
    comment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL REFERENCES tickets(ticket_id) ON DELETE CASCADE,
    parent_comment_id UUID REFERENCES comments(comment_id) ON DELETE SET NULL,
    author_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    author_name VARCHAR(200) NOT NULL,
    author_email VARCHAR(255) NOT NULL,
    content_html TEXT NOT NULL,
    visibility_level VARCHAR(30) NOT NULL DEFAULT 'public' CHECK (visibility_level IN ('public', 'internal', 'vendor_share')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 15. TASKS TABLE
CREATE TABLE tasks (
    task_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL REFERENCES tickets(ticket_id) ON DELETE CASCADE,
    parent_task_id UUID REFERENCES tasks(task_id) ON DELETE SET NULL,
    title VARCHAR(300) NOT NULL,
    description TEXT,
    assigned_to UUID REFERENCES users(user_id) ON DELETE SET NULL,
    assigned_unit_id UUID REFERENCES units(unit_id) ON DELETE SET NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'TODO' CHECK (status IN ('TODO', 'IN_PROGRESS', 'ON_HOLD', 'DONE', 'CANCELLED')),
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    due_at TIMESTAMP,
    shift_id UUID REFERENCES shifts(shift_id) ON DELETE SET NULL,
    created_by UUID NOT NULL REFERENCES users(user_id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 16. HANDOVERS TABLE
CREATE TABLE handovers (
    handover_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES tasks(task_id) ON DELETE CASCADE,
    from_user_id UUID NOT NULL REFERENCES users(user_id),
    to_user_id UUID REFERENCES users(user_id),
    target_shift_id UUID NOT NULL REFERENCES shifts(shift_id),
    handover_note TEXT NOT NULL,
    handed_over_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_accepted BOOLEAN NOT NULL DEFAULT FALSE
);

-- 17. ESCALATIONS TABLE
CREATE TABLE escalations (
    escalation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_ticket_id UUID NOT NULL REFERENCES tickets(ticket_id) ON DELETE CASCADE,
    vendor_ticket_id UUID REFERENCES tickets(ticket_id) ON DELETE SET NULL,
    vendor_id UUID NOT NULL REFERENCES users(user_id), -- Vendors are users with VENDOR role
    escalated_by UUID NOT NULL REFERENCES users(user_id),
    reason TEXT NOT NULL,
    escalated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP
);

-- 18. RATINGS TABLE
CREATE TABLE ratings (
    rating_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL UNIQUE REFERENCES tickets(ticket_id) ON DELETE CASCADE,
    score SMALLINT NOT NULL CHECK (score >= 1 AND score <= 5),
    comment TEXT,
    rated_by_name VARCHAR(200) NOT NULL,
    rated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 19. BUSINESS HOURS TABLE
CREATE TABLE business_hours (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    unit_id UUID NOT NULL REFERENCES units(unit_id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week >= 1 AND day_of_week <= 7), -- 1: Monday, 7: Sunday
    open_time TIME NOT NULL,
    close_time TIME NOT NULL,
    is_workday BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (unit_id, day_of_week)
);

-- 20. HOLIDAYS TABLE
CREATE TABLE holidays (
    holiday_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    holiday_date DATE NOT NULL UNIQUE,
    description VARCHAR(255)
);

-- =========================================================================
-- DATABASE INDEXES FOR PERFORMANCE OPTIMIZATION
-- =========================================================================
CREATE INDEX idx_tickets_number ON tickets(ticket_number);
CREATE INDEX idx_tickets_status ON tickets(status);
CREATE INDEX idx_tickets_priority ON tickets(priority);
CREATE INDEX idx_tickets_unit_id ON tickets(unit_id);
CREATE INDEX idx_tickets_requester_user_id ON tickets(requester_user_id);
CREATE INDEX idx_tickets_deadline ON tickets(deadline_at);

CREATE INDEX idx_comments_ticket_id ON comments(ticket_id);
CREATE INDEX idx_comments_parent ON comments(parent_comment_id);

CREATE INDEX idx_tasks_ticket_id ON tasks(ticket_id);
CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to);

CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX idx_user_roles_role_id ON user_roles(role_id);

CREATE INDEX idx_role_route_access_role_id ON role_route_access(role_id);
CREATE INDEX idx_role_menu_access_role_id ON role_menu_access(role_id);

CREATE INDEX idx_handovers_task_id ON handovers(task_id);
CREATE INDEX idx_escalations_parent_ticket ON escalations(parent_ticket_id);
