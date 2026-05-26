package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.Handover;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface HandoverRepository extends JpaRepository<Handover, UUID> {
    List<Handover> findByToUserUserIdAndIsAccepted(UUID toUserId, boolean isAccepted);
    List<Handover> findByTargetShiftShiftIdAndIsAccepted(UUID targetShiftId, boolean isAccepted);
}
