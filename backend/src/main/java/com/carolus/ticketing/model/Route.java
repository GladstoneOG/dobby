package com.carolus.ticketing.model;

import jakarta.persistence.*;
import lombok.*;
import java.util.UUID;

@Entity
@Table(name = "routes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Route {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "route_id")
    private UUID routeId;

    @Column(name = "route_path", nullable = false)
    private String routePath;

    @Column(name = "http_method", nullable = false)
    private String httpMethod;

    @Column(name = "route_name", nullable = false)
    private String routeName;

    @Column(name = "module", nullable = false)
    private String module;

    @Column(name = "is_public", nullable = false)
    @Builder.Default
    private boolean isPublic = false;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private boolean isActive = true;

    @Column(name = "description")
    private String description;
}
