package com.carolus.ticketing.model;

import jakarta.persistence.*;
import lombok.*;
import java.util.UUID;

@Entity
@Table(name = "menus")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Menu {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "menu_id")
    private UUID menuId;

    @Column(name = "parent_id")
    private UUID parentId;

    @Column(name = "menu_name", nullable = false)
    private String menuName;

    @Column(name = "menu_code", nullable = false, unique = true)
    private String menuCode;

    @Column(name = "menu_url")
    private String menuUrl;

    @Column(name = "icon")
    private String icon;

    @Column(name = "order_index", nullable = false)
    @Builder.Default
    private int orderIndex = 0;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private boolean isActive = true;

    @Column(name = "is_visible", nullable = false)
    @Builder.Default
    private boolean isVisible = true;
}
