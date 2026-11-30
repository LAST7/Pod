import { UUID } from "node:crypto";

import type { Capture, QueryCaptureOptions } from "#types/capture.js";
import type {
    GeneralTaskUpdate,
    QueryTaskOptions,
    Task,
    TaskPeriodOptions,
    TaskStatus,
    TaskTimeUpdate
} from "#types/task.js";

export interface PodStore {
    queryTasks(options: QueryTaskOptions): Array<Task>;
    queryTaskById(id: UUID): Array<Task>;
    queryTasksInPeriod(options: TaskPeriodOptions): Array<Task>;
    queryCaptures(options: QueryCaptureOptions): Array<Capture>;
    queryCaptureById(id: UUID): Array<Capture>;
    writeCapture(capture: Capture): void;
    writeTaskWithCapture(capture: Capture, task: Task): void;
    updateTaskGeneral(id: UUID, updates: GeneralTaskUpdate): Task | undefined;
    updateTaskStatus(id: UUID, status: TaskStatus, abandonReason: string | null): Task | undefined;
    updateTaskTime(id: UUID, update: TaskTimeUpdate): Task | undefined;
    deleteTask(id: UUID): void;
    // TODO:
    // logToolCall(entry): void;
}

export interface TaskStore {
    queryTasks(options: QueryTaskOptions): Array<Task>;
    queryTaskById(id: UUID): Array<Task>;
    queryTasksInPeriod(options: TaskPeriodOptions): Array<Task>;
    updateTaskGeneral(id: UUID, updates: GeneralTaskUpdate): Task | undefined;
    updateTaskStatus(id: UUID, status: TaskStatus, abandonReason: string | null): Task | undefined;
    updateTaskTime(id: UUID, update: TaskTimeUpdate): Task | undefined;
    writeTaskWithCapture(capture: Capture, task: Task): void;
    deleteTask(id: UUID): void;
}

export interface CaptureStore {
    queryCaptureById(id: UUID): Array<Capture>;
    queryCaptures(options: QueryCaptureOptions): Array<Capture>;
    writeCapture(capture: Capture): void;
}

// TODO:
// export interface ToolCallStore {
//     logToolCall(entry: ToolCallLogEntry): void;
// }
