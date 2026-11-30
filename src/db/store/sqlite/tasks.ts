import { UUID } from "node:crypto";
import type { GeneralTaskUpdate, TaskTimeUpdate } from "#types/task.js";

import { Database } from "better-sqlite3";

import { taskDateColumns } from "#utils/formatTask.js";

import type { TaskStore } from "#types/store.js";
import type { Capture } from "#types/capture.js";
import {
    TaskStatus,
    TaskType,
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
    abandon_reason: string | null;
    created_at: string;
}

const TASK_ROW_COLUMNS =
    "id, type, title, description, status, start_date, due_date, abandon_reason, created_at";

function toTask(row: TaskRow): Task {
    // TODO: type check
    const shared = {
        id: row.id as UUID,
        title: row.title,
        description: row.description ?? "",
        status: row.status as TaskStatus,
        abandonReason: row.abandon_reason,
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

function queryTaskById(db: Database, id: UUID): Array<Task> {
    const rows = db
        .prepare(`
            SELECT ${TASK_ROW_COLUMNS} FROM tasks
            WHERE id = @id
        `)
        .all({ id }) as Array<TaskRow>;
    return rows.map(toTask);
}

function queryTasks(db: Database, options: QueryTaskOptions): Array<Task> {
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
}

function queryTasksInPeriod(db: Database, options: TaskPeriodOptions): Array<Task> {
    // TODO: refactor this to fit the new three types of tasks
    // INFO: use COALESCE for tasks that has a open boundary
    // for example tasks with a `start_date` but without a `due_date`
    const limit = options.limit || 100;
    const rows = db
        .prepare(`
            SELECT ${TASK_ROW_COLUMNS} FROM tasks
            WHERE COALESCE(start_date, due_date) <= @end
            AND COALESCE(due_date, start_date) >= @start
            ORDER BY created_at DESC
            LIMIT @limit
        `)
        .all({ ...options, limit }) as Array<TaskRow>;
    return rows.map(toTask);
}

function updateTaskGeneral(db: Database, id: UUID, updates: GeneralTaskUpdate): Task | undefined {
    const assignments: Array<string> = [];
    const params: Record<string, unknown> = { id };
    if (updates.title !== undefined) {
        assignments.push("title = @title");
        params.title = updates.title;
    }
    if (updates.description !== undefined) {
        assignments.push("description = @description");
        params.description = updates.description;
    }
    if (assignments.length > 0) {
        db.prepare(`UPDATE tasks SET ${assignments.join(", ")} WHERE id = @id`).run(params);
    }
    return queryTaskById(db, id)[0];
}

function updateTaskStatus(
    db: Database,
    id: UUID,
    status: TaskStatus,
    abandonReason: string | null
): Task | undefined {
    db.prepare(`
        UPDATE tasks
        SET status = @status,
            abandon_reason = CASE WHEN @status = 'abandon' THEN @abandonReason ELSE abandon_reason END,
            completed_at = CASE WHEN @status = 'done' THEN CURRENT_TIMESTAMP ELSE NULL END
        WHERE id = @id
    `).run({ id, status, abandonReason });

    return queryTaskById(db, id)[0];
}

function updateTaskTime(db: Database, id: UUID, update: TaskTimeUpdate): Task | undefined {
    const period = update.period;
    let startDate: string | null = null;
    let dueDate: string | null = null;

    if (period.type === TaskType.Interval) {
        startDate = period.startDate ?? null;
        dueDate = period.dueDate ?? null;
    } else if (period.type === TaskType.Point) {
        dueDate = period.dueDate;
    }

    db.prepare(`
        UPDATE tasks
        SET type = @type,
            start_date = @startDate,
            due_date = @dueDate,
            status = CASE WHEN @defer THEN @deferStatus ELSE status END,
            deferred_count = deferred_count + CASE WHEN @defer THEN 1 ELSE 0 END
        WHERE id = @id
    `).run({
        id,
        type: period.type,
        startDate,
        dueDate,
        defer: update.defer ? 1 : 0,
        deferStatus: TaskStatus.Defer
    });
    return queryTaskById(db, id)[0];
}

function writeTaskWithCapture(db: Database, capture: Capture, task: Task): void {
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

function deleteTask(db: Database, id: UUID): void {
    db.prepare("DELETE t FROM tasks WHERE t.id = (?)").run(id);
}

export function createSqliteTaskStore(db: Database): TaskStore {
    return {
        queryTaskById: queryTaskById.bind(null, db),
        queryTasks: queryTasks.bind(null, db),
        queryTasksInPeriod: queryTasksInPeriod.bind(null, db),
        updateTaskGeneral: updateTaskGeneral.bind(null, db),
        updateTaskStatus: updateTaskStatus.bind(null, db),
        updateTaskTime: updateTaskTime.bind(null, db),
        writeTaskWithCapture: writeTaskWithCapture.bind(null, db),
        deleteTask: deleteTask.bind(null, db)
    };
}
