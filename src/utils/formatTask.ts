import { Task, TaskStatus, TaskType } from "#types/task.js";
import { formatLocalDateTime, getLocalDateTimeInfo } from "./time.js";

export function taskDateColumns(task: Task): { startDate: string | null; dueDate: string | null } {
    switch (task.type) {
        case TaskType.Interval:
            return { startDate: task.startDate, dueDate: task.dueDate };
        case TaskType.Point:
            return { startDate: null, dueDate: task.dueDate };
        case TaskType.Undated:
            return { startDate: null, dueDate: null };
        default: {
            // Compile error if TaskType ever gains a fourth member:
            const _exhaustive: never = task;
            throw new Error(`Unknown task type: ${(_exhaustive as Task).type}`);
        }
    }
}

export function formatTask(task: Task): { type: "text"; text: string } {
    const { startDate, dueDate } = taskDateColumns(task);

    // INFO: calculating due info for LLM's conciseness
    let dueInfo = null;
    switch (task.type) {
        case TaskType.Interval:
            dueInfo = getLocalDateTimeInfo(task.startDate);
            break;

        case TaskType.Point:
            dueInfo = getLocalDateTimeInfo(task.dueDate);
            break;

        case TaskType.Undated:
        // case `Undated` does not need due info

        default:
            break;
    }

    const abandonReason = task.status === TaskStatus.Abandon ? task.abandonReason : null;

    // BAD: poor performance, but whatever
    return {
        type: "text" as const,
        text: [
            `ID: ${task.id}`,
            `Title: ${task.title}`,
            `Type: ${task.type}`,
            `Status: ${task.status}`,
            `Description: ${task.description}`,
            `Start Date: ${startDate ? formatLocalDateTime(startDate).toString() : null}`,
            `Due Date: ${dueDate ? formatLocalDateTime(dueDate).toString() : null}`,
            // Remaining (truncated): 3 days | exact: 72h 10m`
            dueInfo
                ? `Remaining (truncated): ${dueInfo.daysRemain} days | exact: ${dueInfo.hoursRemain} hour(s) ${dueInfo.additionalMin} min(s).`
                : null,
            abandonReason ? `Abandon Reason: ${abandonReason}` : null,
            `Created at: ${formatLocalDateTime(task.createdAt).toString()}`
        ].join("\n")
    };
}
