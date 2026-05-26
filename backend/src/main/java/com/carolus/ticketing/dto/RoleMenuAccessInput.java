package com.carolus.ticketing.dto;

import lombok.Data;
import java.util.UUID;

@Data
public class RoleMenuAccessInput {
    private UUID menuId;
    private boolean canView;
    private boolean canCreate;
    private boolean canEdit;
    private boolean canDelete;
    private boolean canExport;
}
