package com.carolus.ticketing.controller;

import com.carolus.ticketing.model.*;
import com.carolus.ticketing.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/master")
public class MasterController {

    private final UnitRepository unitRepository;
    private final ServiceRepository serviceRepository;
    private final ServiceDetailRepository serviceDetailRepository;

    public MasterController(UnitRepository unitRepository,
                            ServiceRepository serviceRepository,
                            ServiceDetailRepository serviceDetailRepository) {
        this.unitRepository = unitRepository;
        this.serviceRepository = serviceRepository;
        this.serviceDetailRepository = serviceDetailRepository;
    }

    @GetMapping("/units")
    public ResponseEntity<List<Unit>> getUnits() {
        return ResponseEntity.ok(unitRepository.findAll());
    }

    @GetMapping("/services")
    public ResponseEntity<List<com.carolus.ticketing.model.Service>> getServices(@RequestParam("unitId") UUID unitId) {
        return ResponseEntity.ok(serviceRepository.findByUnitUnitIdAndIsActive(unitId, true));
    }

    @GetMapping("/service-details")
    public ResponseEntity<List<ServiceDetail>> getDetails(@RequestParam("serviceId") UUID serviceId) {
        return ResponseEntity.ok(serviceDetailRepository.findByServiceServiceIdAndIsActive(serviceId, true));
    }
}
