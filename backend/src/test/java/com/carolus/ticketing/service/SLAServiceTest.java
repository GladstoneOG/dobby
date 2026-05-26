package com.carolus.ticketing.service;

import com.carolus.ticketing.model.BusinessHours;
import com.carolus.ticketing.model.Holiday;
import com.carolus.ticketing.model.SlaConfig;
import com.carolus.ticketing.repository.BusinessHoursRepository;
import com.carolus.ticketing.repository.HolidayRepository;
import com.carolus.ticketing.repository.SlaConfigRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

class SLAServiceTest {

    @Mock
    private SlaConfigRepository slaConfigRepository;

    @Mock
    private BusinessHoursRepository businessHoursRepository;

    @Mock
    private HolidayRepository holidayRepository;

    @InjectMocks
    private SLAService slaService;

    private UUID unitId;
    private UUID serviceId;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        unitId = UUID.randomUUID();
        serviceId = UUID.randomUUID();
    }

    @Test
    void testCalculateSLA_247_Critical() {
        // Critical defaults to 120 minutes (2 Hours) and is_24_7 = true
        when(slaConfigRepository.findByUnitUnitIdAndServiceServiceIdAndPriority(any(), any(), any()))
                .thenReturn(Optional.empty());
        when(slaConfigRepository.findByUnitUnitIdAndPriority(any(), any()))
                .thenReturn(Optional.empty());

        LocalDateTime start = LocalDateTime.of(2026, 5, 26, 23, 0); // 11 PM
        LocalDateTime expected = start.plusMinutes(120); // 1 AM next day

        LocalDateTime result = slaService.calculateSLA(unitId, serviceId, "CRITICAL", start);

        assertEquals(expected, result, "Critical 24/7 SLA should add wall-clock time directly");
    }

    @Test
    void testCalculateSLA_BusinessHours_Workday() {
        // High priority = 240 minutes (4 Hours), business hours 08:00 - 17:00
        SlaConfig config = SlaConfig.builder()
                .resolutionTimeTargetMinutes(240)
                .is247(false)
                .build();

        when(slaConfigRepository.findByUnitUnitIdAndServiceServiceIdAndPriority(unitId, serviceId, "HIGH"))
                .thenReturn(Optional.of(config));

        // Mock Business Hours for Tuesday (Day 2 of week: 1=Mon, 2=Tue, etc.)
        BusinessHours tueHours = BusinessHours.builder()
                .dayOfWeek(2)
                .openTime(LocalTime.of(8, 0))
                .closeTime(LocalTime.of(17, 0))
                .isWorkday(true)
                .build();
        when(businessHoursRepository.findByUnitUnitIdAndDayOfWeek(unitId, 2))
                .thenReturn(Optional.of(tueHours));

        when(holidayRepository.existsByHolidayDate(any())).thenReturn(false);

        // Start on Tuesday 10:00 AM. 4 Hours resolution -> 02:00 PM (14:00)
        LocalDateTime start = LocalDateTime.of(2026, 5, 26, 10, 0); // 2026-05-26 is Tuesday
        LocalDateTime expected = LocalDateTime.of(2026, 5, 26, 14, 0);

        LocalDateTime result = slaService.calculateSLA(unitId, serviceId, "HIGH", start);

        assertEquals(expected, result, "SLA should fit on the same business day");
    }

    @Test
    void testCalculateSLA_BusinessHours_WeekendSkip() {
        // Medium priority = 480 minutes (8 Hours), business hours 08:00 - 17:00
        SlaConfig config = SlaConfig.builder()
                .resolutionTimeTargetMinutes(480)
                .is247(false)
                .build();

        when(slaConfigRepository.findByUnitUnitIdAndServiceServiceIdAndPriority(unitId, serviceId, "MEDIUM"))
                .thenReturn(Optional.of(config));

        // Mock Business Hours: Monday=Workday, Sunday=Non-workday
        BusinessHours monHours = BusinessHours.builder()
                .dayOfWeek(1)
                .openTime(LocalTime.of(8, 0))
                .closeTime(LocalTime.of(17, 0))
                .isWorkday(true)
                .build();
        BusinessHours sunHours = BusinessHours.builder()
                .dayOfWeek(7)
                .openTime(LocalTime.of(8, 0))
                .closeTime(LocalTime.of(17, 0))
                .isWorkday(false)
                .build();

        when(businessHoursRepository.findByUnitUnitIdAndDayOfWeek(unitId, 1)).thenReturn(Optional.of(monHours));
        when(businessHoursRepository.findByUnitUnitIdAndDayOfWeek(unitId, 7)).thenReturn(Optional.of(sunHours));
        when(holidayRepository.existsByHolidayDate(any())).thenReturn(false);

        // Start on Sunday 10:00 AM (Non-workday).
        // Since Sunday is non-workday, it should jump to Monday morning 08:00, then count 8 hours -> Monday 16:00 (4:00 PM)
        LocalDateTime start = LocalDateTime.of(2026, 5, 24, 10, 0); // 2026-05-24 is Sunday
        LocalDateTime expected = LocalDateTime.of(2026, 5, 25, 16, 0); // Monday 16:00

        LocalDateTime result = slaService.calculateSLA(unitId, serviceId, "MEDIUM", start);

        assertEquals(expected, result, "SLA should skip weekend non-workday and start on Monday morning");
    }

    @Test
    void testCalculateSLA_BusinessHours_HolidaySkip() {
        // High priority = 240 minutes (4 Hours), business hours 08:00 - 17:00
        SlaConfig config = SlaConfig.builder()
                .resolutionTimeTargetMinutes(240)
                .is247(false)
                .build();

        when(slaConfigRepository.findByUnitUnitIdAndServiceServiceIdAndPriority(unitId, serviceId, "HIGH"))
                .thenReturn(Optional.of(config));

        // Mock Business Hours for Tuesday (Day 2) and Wednesday (Day 3)
        BusinessHours tueHours = BusinessHours.builder()
                .dayOfWeek(2)
                .openTime(LocalTime.of(8, 0))
                .closeTime(LocalTime.of(17, 0))
                .isWorkday(true)
                .build();
        BusinessHours wedHours = BusinessHours.builder()
                .dayOfWeek(3)
                .openTime(LocalTime.of(8, 0))
                .closeTime(LocalTime.of(17, 0))
                .isWorkday(true)
                .build();

        when(businessHoursRepository.findByUnitUnitIdAndDayOfWeek(unitId, 2)).thenReturn(Optional.of(tueHours));
        when(businessHoursRepository.findByUnitUnitIdAndDayOfWeek(unitId, 3)).thenReturn(Optional.of(wedHours));

        // Mock Holiday on Tuesday May 26th
        LocalDate holidayDate = LocalDate.of(2026, 5, 26);
        when(holidayRepository.existsByHolidayDate(holidayDate)).thenReturn(true);
        when(holidayRepository.existsByHolidayDate(LocalDate.of(2026, 5, 27))).thenReturn(false);

        // Start on Tuesday May 26th at 10:00 AM (Holiday).
        // Should skip to Wednesday May 27th morning at 08:00 AM, then add 4 hours -> Wednesday 12:00 PM
        LocalDateTime start = LocalDateTime.of(2026, 5, 26, 10, 0); // Tuesday
        LocalDateTime expected = LocalDateTime.of(2026, 5, 27, 12, 0); // Wednesday

        LocalDateTime result = slaService.calculateSLA(unitId, serviceId, "HIGH", start);

        assertEquals(expected, result, "SLA should skip holiday and resume on the next business day");
    }
}
