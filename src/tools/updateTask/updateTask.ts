import { UUID } from "node:crypto";

import { TextContent } from "@earendil-works/pi-ai";
import { Value } from "typebox/value";

import { UpdateTaskStatusSchema } from "#tools/schemas/updateTaskSchema.js";
import { formatTask } from "#utils/formatTask.js";
import { logger } from "#utils/logger.js";
import { makeTypeErrToolResult } from "#utils/toolArgParser.js";

import type { AgentTool } from "@earendil-works/pi-agent-core";
import type { PodStore } from "#types/store.js";
import { TaskStatus } from "#types/task.js";

export function createUpdateTaskStatusTool(
    store: PodStore
): AgentTool<typeof UpdateTaskStatusSchema> {
    return {
        name: "update_task_status",
        label: "update a task status or abandon it",
        description:
            "Update an existing task's status by its exact UUID. Use abandon only when the user explicitly abandons it.",
        parameters: UpdateTaskStatusSchema,

        async execute(_toolCallId, params: unknown) {
            if (!Value.Check(UpdateTaskStatusSchema, params)) {
                const errResult = makeTypeErrToolResult(UpdateTaskStatusSchema, params);
                logger.error(
                    `<updateTask:status> invalid parameters: ${(errResult.content[0] as TextContent).text}`
                );
                return errResult;
            }

            try {
                const { targetTaskId, status } = params;
                const abandonReason =
                    params.status === TaskStatus.Abandon ? (params.abandonReason ?? null) : null;

                const task = store.updateTaskStatus(targetTaskId as UUID, status, abandonReason);

                return {
                    content: [
                        {
                            type: "text",
                            text: task
                                ? `Updated task:\n${formatTask(task).text}`
                                : "Task not found."
                        }
                    ],
                    details: params,
                    isError: !task
                };
            } catch (error: unknown) {
                logger.error(error);
                return {
                    isError: true,
                    content: [
                        {
                            type: "text",
                            text: error instanceof Error ? error.message : String(error)
                        }
                    ],
                    details: null
                };
            }
        }
    };
}
