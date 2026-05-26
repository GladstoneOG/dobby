package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.BusinessHours;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BusinessHoursRepository extends JpaRepository<BusinessHours, UUID> {
    List<BusinessHours> findByUnitUnitId(UUID unitId);
    Optional<BusinessHours> findByUnitUnitIdAndDayOfWeek(UUID unitId, int dayOfWeek);
}
