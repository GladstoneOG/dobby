package com.carolus.ticketing.service;

import com.carolus.ticketing.model.*;
import com.carolus.ticketing.repository.BusinessHoursRepository;
import com.carolus.ticketing.repository.HolidayRepository;
import com.carolus.ticketing.repository.SlaConfigRepository;
import org.springframework.stereotype.Service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Optional;
import java.util.UUID;

@Service
public class SLAService {

    private final SlaConfigRepository slaConfigRepository;
    private final BusinessHoursRepository businessHoursRepository;
    private final HolidayRepository holidayRepository;

    public SLAService(SlaConfigRepository slaConfigRepository,
                      BusinessHoursRepository businessHoursRepository,
                      HolidayRepository holidayRepository) {
        this.slaConfigRepository = slaConfigRepository;
        this.businessHoursRepository = businessHoursRepository;
        this.holidayRepository = holidayRepository;
    }

    public LocalDateTime calculateSLA(UUID unitId, UUID serviceId, String priority, LocalDateTime startDateTime) {
        // 1. Get SLA targets
        int resolutionMinutes = 24 * 60; // Default: 24 Hours
        boolean is247 = false;

        Optional<SlaConfig> configOpt = slaConfigRepository.findByUnitUnitIdAndServiceServiceIdAndPriority(unitId, serviceId, priority);
        if (configOpt.isEmpty()) {
            configOpt = slaConfigRepository.findByUnitUnitIdAndPriority(unitId, priority);
        }

        if (configOpt.isPresent()) {
            resolutionMinutes = configOpt.get().getResolutionTimeTargetMinutes();
            is247 = configOpt.get().is247();
        } else {
            // Default fallback
            switch (priority.toUpperCase()) {
                case "CRITICAL":
                    resolutionMinutes = 120; // 2 Hours
                    is247 = true; // Critical defaults to 24/7
                    break;
                case "HIGH":
                    resolutionMinutes = 240; // 4 Hours
                    break;
                case "MEDIUM":
                    resolutionMinutes = 24 * 60; // 24 Hours
                    break;
                case "LOW":
                    resolutionMinutes = 72 * 60; // 72 Hours
                    break;
            }
        }

        // 2. Case A: 24/7 SLA calculation
        if (is247) {
            return startDateTime.plusMinutes(resolutionMinutes);
        }

        // 3. Case B: Business Hours & Holiday SLA calculation
        return calculateBusinessSLA(unitId, startDateTime, resolutionMinutes);
    }

    private LocalDateTime calculateBusinessSLA(UUID unitId, LocalDateTime startDateTime, int targetMinutes) {
        LocalDateTime current = startDateTime;
        int remainingMinutes = targetMinutes;

        while (remainingMinutes > 0) {
            LocalDate date = current.toLocalDate();
            DayOfWeek dayOfWeek = date.getDayOfWeek();
            int dayOfWeekValue = dayOfWeek.getValue(); // 1 (Mon) - 7 (Sun)

            // Check if today is a holiday
            boolean isHoliday = holidayRepository.existsByHolidayDate(date);

            // Fetch business hours for the unit
            Optional<BusinessHours> hoursOpt = businessHoursRepository.findByUnitUnitIdAndDayOfWeek(unitId, dayOfWeekValue);

            if (isHoliday || hoursOpt.isEmpty() || !hoursOpt.get().isWorkday()) {
                // Non-workday -> jump to start of next day at 08:00
                current = date.plusDays(1).atTime(LocalTime.of(8, 0));
                continue;
            }

            BusinessHours hours = hoursOpt.get();
            LocalTime openTime = hours.getOpenTime();
            LocalTime closeTime = hours.getCloseTime();

            if (current.toLocalTime().isBefore(openTime)) {
                // Before opening -> start counting from open time today
                current = date.atTime(openTime);
            }

            if (current.toLocalTime().isAfter(closeTime) || current.toLocalTime().equals(closeTime)) {
                // After closing -> jump to start of next day at 08:00
                current = date.plusDays(1).atTime(LocalTime.of(8, 0));
                continue;
            }

            // Inside business hours
            LocalDateTime closingToday = date.atTime(closeTime);
            long minutesLeftToday = java.time.Duration.between(current, closingToday).toMinutes();

            if (remainingMinutes <= minutesLeftToday) {
                // SLA fits in today
                current = current.plusMinutes(remainingMinutes);
                remainingMinutes = 0;
            } else {
                // SLA exceeds today -> exhaust today's minutes and jump to next morning
                remainingMinutes -= minutesLeftToday;
                current = date.plusDays(1).atTime(LocalTime.of(8, 0));
            }
        }

        return current;
    }
}
