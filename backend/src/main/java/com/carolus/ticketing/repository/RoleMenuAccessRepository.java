package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.RoleMenuAccess;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface RoleMenuAccessRepository extends JpaRepository<RoleMenuAccess, UUID> {
    List<RoleMenuAccess> findByRoleRoleId(UUID roleId);
    List<RoleMenuAccess> findByRoleRoleCode(String roleCode);
    void deleteByRoleRoleId(UUID roleId);
}
