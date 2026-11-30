import { UUID } from "node:crypto";

import Format from "typebox/format";

import type { Capture, QueryCaptureOptions, SourceType } from "#types/capture.js";
import type { CaptureStore } from "#types/store.js";
import type { Database } from "better-sqlite3";

interface CaptureRow {
    id: string;
    raw_content: string;
    source_type: string;
    created_at: string;
}

const CAPTURE_ROW_COLUMNS = "id, raw_content, source_type, created_at";

function toCapture(row: CaptureRow): Capture {
    // TODO: type check
    return {
        id: row.id as UUID,
        rawContent: row.raw_content ?? "",
        sourceType: row.source_type as SourceType,
        createdAt: row.created_at
    };
}

export function createSqliteCaptureStore(db: Database): CaptureStore {
    return {
        queryCaptureById(id: UUID) {
            const rows = db
                .prepare(`
                    SELECT ${CAPTURE_ROW_COLUMNS} FROM Captures
                    WHERE id = @id
                `)
                .all({ id }) as Array<CaptureRow>;

            return rows.map(toCapture);
        },
        queryCaptures(options: QueryCaptureOptions) {
            const { source_type, before, after, limit } = options;

            const beforeISODate = before && Format.IsDateTime(before) ? before : null;
            const afterISODate = after && Format.IsDateTime(after) ? after : null;

            if (beforeISODate && afterISODate && beforeISODate < afterISODate)
                throw new Error(
                    "Invalid time period for toolcall: after must be earlier than before"
                );

            const conditions: Array<string> = [];
            const params: Record<string, unknown> = { limit };

            if (source_type) {
                conditions.push("source_type = @source_type");
                params.source_type = source_type;
            }
            if (beforeISODate) {
                conditions.push("created_at <= @before");
                params.before = beforeISODate;
            }
            if (afterISODate) {
                conditions.push("created_at >= @after");
                params.after = afterISODate;
            }

            const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

            const rows = db
                .prepare(`
                    SELECT ${CAPTURE_ROW_COLUMNS} FROM Captures
                    ${whereClause}
                    ORDER BY created_at DESC
                    LIMIT @limit
                `)
                .all(params) as Array<CaptureRow>;

            return rows.map(toCapture);
        },

        writeCapture(capture: Capture) {
            db.prepare(
                "INSERT INTO captures (id, raw_content, source_type, created_at) VALUES (?, ?, ?, ?)"
            ).run(capture.id, capture.rawContent, capture.sourceType, capture.createdAt);
        }
    };
}
