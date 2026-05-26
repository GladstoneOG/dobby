package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.Unit;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface UnitRepository extends JpaRepository<Unit, UUID> {
    Optional<Unit> findByUnitCode(String unitCode);
}
