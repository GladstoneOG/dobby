package com.carolus.ticketing.repository;

import com.carolus.ticketing.model.Route;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface RouteRepository extends JpaRepository<Route, UUID> {
    Optional<Route> findByRoutePathAndHttpMethod(String routePath, String httpMethod);
}
