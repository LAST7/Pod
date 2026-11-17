import { Task } from "#types/task.js";

export function formatTask(task: Task): { type: "text"; text: string } {
    return {
        type: "text" as const,
        text: [
            `ID: ${task.id}`,
            `Title: ${task.title}`,
            `Status: ${task.status}`,
            `Description: ${task.description}`,
            `Time Scope: ${task.time_scope}`,
            `Start Date: ${task.start_date}`,
            `Due Date: ${task.due_date}`,
            `Created at: ${task.created_at}`
        ].join("\n")
    };
}
