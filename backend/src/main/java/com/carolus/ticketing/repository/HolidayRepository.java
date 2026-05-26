package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.Holiday;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

public interface HolidayRepository extends JpaRepository<Holiday, UUID> {
    Optional<Holiday> findByHolidayDate(LocalDate date);
    boolean existsByHolidayDate(LocalDate date);
}
