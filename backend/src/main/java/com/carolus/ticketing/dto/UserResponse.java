package com.carolus.ticketing.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class UserResponse {
    private UUID userId;
    private String username;
    private String email;
    private String fullName;
    private String phone;
    private UnitInfo unit;
    private List<String> roles;
    private boolean isActive;
    private boolean isVerified;
    private LocalDateTime createdAt;

    @Data
    @Builder
    public static class UnitInfo {
        private UUID unitId;
        private String unitName;
        private String unitCode;
    }
}
