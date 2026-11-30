import { UUID } from "node:crypto";

export enum TaskStatus {
    Pending = "pending",
    Done = "done",
    WIP = "wip",
    Suspend = "suspend",
    Defer = "defer",
    Abandon = "abandon"
}

export enum TaskType {
    Point = "point",
    Interval = "interval",
    Undated = "undated"
}

interface BasicTask {
    id: UUID;
    title: string;
    description: string;
    status: TaskStatus;
    abandonReason: string | null;
    createdAt: string;
}

export interface IntervalTask extends BasicTask {
    type: TaskType.Interval;
    startDate: string;
    dueDate: string;
}

export interface PointTask extends BasicTask {
    type: TaskType.Point;
    dueDate: string;
}

export interface UndatedTask extends BasicTask {
    type: TaskType.Undated;
}

export type Task = IntervalTask | PointTask | UndatedTask;

export interface QueryTaskOptions {
    title?: string;
    status?: string;
    limit?: number;
}

export interface TaskPeriodOptions {
    start: string;
    end: string;
    limit?: number;
}

export interface GeneralTaskUpdate {
    title?: string;
    description?: string;
}

export interface TaskTimeUpdate {
    period:
        | { type: TaskType.Interval; startDate?: string; dueDate?: string }
        | { type: TaskType.Point; dueDate: string }
        | { type: TaskType.Undated };
    defer: boolean;
}
