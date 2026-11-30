import { UUID } from "node:crypto";

import { TextContent } from "@earendil-works/pi-ai";
import { Value } from "typebox/value";

import { logger } from "#utils/logger.js";
import { makeTypeErrToolResult } from "#utils/toolArgParser.js";
import { formatTask } from "#utils/formatTask.js";

import type { AgentTool } from "@earendil-works/pi-agent-core";
import type { PodStore } from "#types/store.js";

import { GeneralUpdateSchema } from "#tools/schemas/updateTaskSchema.js";

export function createUpdateTaskGeneralTool(
    store: PodStore
): AgentTool<typeof GeneralUpdateSchema> {
    return {
        name: "update_task_general",
        label: "update task title or description",
        description: "Update the title and/or description of an existing task by its exact UUID.",
        parameters: GeneralUpdateSchema,

        async execute(_toolCallId, params: unknown) {
            if (!Value.Check(GeneralUpdateSchema, params)) {
                const errResult = makeTypeErrToolResult(GeneralUpdateSchema, params);
                logger.error(
                    `<updateTask:general> called with invalid parameters: ${(errResult.content[0] as TextContent).text}`
                );
                return errResult;
            }

            try {
                const { targetTaskId, ...updates } = params;
                const task = store.updateTaskGeneral(targetTaskId as UUID, updates);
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
