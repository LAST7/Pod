interface LocalDateTimeInfo {
    daysRemain: number;
    hoursRemain: number;
    additionalMin: number;
}

const localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

export function formatLocalDateTime(rfc3339: string) {
    return Temporal.Instant.from(rfc3339).toZonedDateTimeISO(localTimeZone);
}

export function getLocalDateTimeInfo(
    rfc3339: string,
    now = Temporal.Now.instant()
): LocalDateTimeInfo {
    const target = Temporal.Instant.from(rfc3339);

    const hoursRemainFrac = now.until(target).total({ unit: "hour" });
    const hoursRemain = Math.trunc(hoursRemainFrac);
    const additionalMin = Math.trunc((hoursRemainFrac - hoursRemain) * 60);

    return {
        daysRemain: Math.trunc(hoursRemain / 24),
        hoursRemain,
        additionalMin
    };
}
