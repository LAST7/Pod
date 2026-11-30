interface LocalDateTimeInfo {
    daysRemain: number;
    hoursRemain: number;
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

    const hoursRemain = Math.trunc(now.until(target).total({ unit: "hour" }));

    return {
        daysRemain: Math.trunc(hoursRemain / 24),
        hoursRemain
    };
}
