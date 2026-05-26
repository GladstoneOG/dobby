package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.Menu;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MenuRepository extends JpaRepository<Menu, UUID> {
    Optional<Menu> findByMenuCode(String menuCode);
    List<Menu> findByIsActiveOrderByOrderIndexAsc(boolean isActive);
}
