package com.carolus.ticketing.model;

import jakarta.persistence.*;
import lombok.*;
import java.util.UUID;

@Entity
@Table(name = "sla_configs", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"unit_id", "service_id", "priority"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SlaConfig {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "sla_config_id")
    private UUID slaConfigId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "unit_id", nullable = false)
    private Unit unit;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "service_id")
    private Service service;

    @Column(name = "priority", nullable = false)
    private String priority; // LOW, MEDIUM, HIGH, CRITICAL

    @Column(name = "response_time_target_minutes", nullable = false)
    private int responseTimeTargetMinutes;

    @Column(name = "resolution_time_target_minutes", nullable = false)
    private int resolutionTimeTargetMinutes;

    @Column(name = "is_24_7", nullable = false)
    @Builder.Default
    private boolean is247 = false;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private boolean isActive = true;
}
