package com.carolus.ticketing.dto;

import lombok.Data;
import java.util.List;
import java.util.UUID;

@Data
public class CreateUserRequest {
    private String username;
    private String email;
    private String fullName;
    private String password;
    private String phone;
    private UUID unitId;
    private List<UUID> roleIds;
}
