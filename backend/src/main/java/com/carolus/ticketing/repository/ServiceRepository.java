package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.Service;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ServiceRepository extends JpaRepository<Service, UUID> {
    List<Service> findByUnitUnitIdAndIsActive(UUID unitId, boolean isActive);
}
