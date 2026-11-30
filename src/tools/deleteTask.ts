import { UUID } from "node:crypto";

import { Value } from "typebox/value";
import { TextContent } from "@earendil-works/pi-ai";

import { logger } from "#utils/logger.js";
import { makeTypeErrToolResult } from "#utils/toolArgParser.js";

import type { AgentTool } from "@earendil-works/pi-agent-core";
import type { PodStore } from "#types/store.js";

import { DeleteTaskSchema } from "./schemas/deleteTaskSchema.js";

export function createDeleteTaskTool(store: PodStore): AgentTool<typeof DeleteTaskSchema> {
    return {
        name: "delete_task",
        label: "delete a task from database by providing its exact UUID.",
        description:
            "Delete a task from database that has the provided UUID. Task dependencies check is not performed/implemented for now.",
        parameters: DeleteTaskSchema,

        async execute(_toolCallId, params: unknown) {
            if (!Value.Check(DeleteTaskSchema, params)) {
                const errResult = makeTypeErrToolResult(DeleteTaskSchema, params);
                logger.error(
                    `<writeTask> tool called with invalid parameter(s): ${(errResult.content[0] as TextContent).text}`
                );
                return errResult;
            }

            const uuid: UUID = params.id as UUID;

            logger.info(`[Toolcall Execution] <deleteTask> starts with id=${uuid}`);

            try {
                store.deleteTask(uuid);

                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Target task deleted.`
                        }
                    ],
                    details: null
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
                    details: params
                };
            }
        }
    };
}
