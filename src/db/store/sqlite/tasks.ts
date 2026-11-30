import { UUID } from "node:crypto";

import { Database } from "better-sqlite3";

import { taskDateColumns } from "#utils/formatTask.js";

import type { TaskStore } from "#types/store.js";
import type { Capture } from "#types/capture.js";
import {
    TaskType,
    TaskStatus,
    type QueryTaskOptions,
    type Task,
    type TaskPeriodOptions
} from "#types/task.js";

// Mirrors the tasks table columns used by the Task domain type; SQLite keeps
// snake_case, the domain layer uses camelCase, and this file is the boundary.
interface TaskRow {
    id: UUID;
    type: string;
    title: string;
    description: string | null;
    status: string;
    start_date: string | null;
    due_date: string | null;
    created_at: string;
}

const TASK_ROW_COLUMNS = "id, type, title, description, status, start_date, due_date, created_at";

function toTask(row: TaskRow): Task {
    // TODO: type check
    const shared = {
        id: row.id as UUID,
        title: row.title,
        description: row.description ?? "",
        status: row.status as TaskStatus,
        createdAt: row.created_at
    };

    switch (row.type) {
        case TaskType.Interval:
            return {
                ...shared,
                type: TaskType.Interval,
                startDate: row.start_date as string,
                dueDate: row.due_date as string
            };
        case TaskType.Point:
            return { ...shared, type: TaskType.Point, dueDate: row.due_date as string };
        case TaskType.Undated:
            return { ...shared, type: TaskType.Undated };
        default:
            throw new Error(`Unknown task type in database row: ${row.type}`);
    }
}

export function createSqliteTaskStore(db: Database): TaskStore {
    return {
        queryTaskById(id: UUID) {
            const rows = db
                .prepare(`
                    SELECT ${TASK_ROW_COLUMNS} FROM tasks
                    WHERE id = @id
                `)
                .all({ id }) as Array<TaskRow>;
            return rows.map(toTask);
        },
        queryTasks(options: QueryTaskOptions) {
            const { title, status, limit = 20 } = options;

            const conditions: Array<string> = [];
            const params: Record<string, unknown> = { limit };

            if (title) {
                conditions.push("title = @title");
                params.title = title;
            }
            if (status) {
                conditions.push("status = @status");
                params.status = status;
            }

            const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

            const rows = db
                .prepare(`
                    SELECT ${TASK_ROW_COLUMNS} FROM tasks
                    ${whereClause}
                    ORDER BY created_at DESC
                    LIMIT @limit
                `)
                .all(params) as Array<TaskRow>;
            return rows.map(toTask);
        },
        queryTasksInPeriod(options: TaskPeriodOptions) {
            // TODO: refactor this to fit the new three types of tasks

            // INFO: use COALESCE for tasks that has a open boundary
            // for example tasks with a `start_date` but without a `due_date`
            if (!options.limit) options.limit = 100;

            const rows = db
                .prepare(`
                    SELECT ${TASK_ROW_COLUMNS} FROM tasks
                    WHERE COALESCE(start_date, due_date) <= @end
                    AND COALESCE(due_date, start_date) >= @start
                    ORDER BY created_at DESC
                    LIMIT @limit
                `)
                .all(options) as Array<TaskRow>;
            return rows.map(toTask);
        },

        writeTaskWithCapture(capture: Capture, task: Task) {
            const { startDate, dueDate } = taskDateColumns(task);

            const saveCaptureAndTask = db.transaction(() => {
                db.prepare(
                    "INSERT INTO captures (id, raw_content, source_type, created_at) VALUES (?, ?, ?, ?)"
                ).run(capture.id, capture.rawContent, capture.sourceType, capture.createdAt);

                db.prepare(
                    "INSERT INTO tasks (id, capture_id, title, type, description, status, start_date, due_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
                ).run(
                    task.id,
                    capture.id,
                    task.title,
                    task.type,
                    task.description,
                    task.status,
                    startDate,
                    dueDate,
                    task.createdAt
                );
            });

            saveCaptureAndTask();
        }
    };
}
