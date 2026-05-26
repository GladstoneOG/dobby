package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.SlaConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface SlaConfigRepository extends JpaRepository<SlaConfig, UUID> {
    Optional<SlaConfig> findByUnitUnitIdAndServiceServiceIdAndPriority(UUID unitId, UUID serviceId, String priority);
    Optional<SlaConfig> findByUnitUnitIdAndPriority(UUID unitId, String priority);
}
