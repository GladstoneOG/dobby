package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.ServiceDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ServiceDetailRepository extends JpaRepository<ServiceDetail, UUID> {
    List<ServiceDetail> findByServiceServiceIdAndIsActive(UUID serviceId, boolean isActive);
}
