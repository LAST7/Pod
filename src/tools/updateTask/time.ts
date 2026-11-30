import { UUID } from "node:crypto";

import { TextContent } from "@earendil-works/pi-ai";
import { Value } from "typebox/value";

import { logger } from "#utils/logger.js";
import { formatTask } from "#utils/formatTask.js";
import { makeTypeErrToolResult } from "#utils/toolArgParser.js";

import type { AgentTool } from "@earendil-works/pi-agent-core";
import type { PodStore } from "#types/store.js";

import { UpdateTaskTimeSchema } from "#tools/schemas/updateTaskSchema.js";

export function createUpdateTaskTimeTool(store: PodStore): AgentTool<typeof UpdateTaskTimeSchema> {
    return {
        name: "update_task_time",
        label: "update task type, dates, or defer it",
        description:
            "Update an existing task's time type and dates by its exact UUID. Set defer true only when the user asks to postpone the task(this will also change task status to 'defer').",
        parameters: UpdateTaskTimeSchema,

        async execute(_toolCallId, params: unknown) {
            if (!Value.Check(UpdateTaskTimeSchema, params)) {
                const errResult = makeTypeErrToolResult(UpdateTaskTimeSchema, params);
                logger.error(
                    `<updateTask:time> invalid parameters: ${(errResult.content[0] as TextContent).text}`
                );
                return errResult;
            }

            try {
                const task = store.updateTaskTime(params.targetTaskId as UUID, {
                    period: params.period,
                    defer: params.defer ?? false
                });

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
