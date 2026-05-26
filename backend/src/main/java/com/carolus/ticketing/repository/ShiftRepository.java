package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.Shift;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface ShiftRepository extends JpaRepository<Shift, UUID> {
}
