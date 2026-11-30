import { UUID } from "node:crypto";

import { Value } from "typebox/value";
import { TextContent } from "@earendil-works/pi-ai";

import { logger } from "#utils/logger.js";
import { formatTask } from "#utils/formatTask.js";
import { makeTypeErrToolResult } from "#utils/toolArgParser.js";

import { PodStore } from "#types/store.js";
import { AgentTool } from "@earendil-works/pi-agent-core";

import { IdQuerySchema } from "./schemas/queryTaskSchema.js";

export function createQueryTaskByIdTool(store: PodStore): AgentTool<typeof IdQuerySchema> {
    return {
        name: "query_task_by_id",
        label: "query database for tasks by the exact UUID",
        description: "Get one specific task from database by providing the exact UUID of it.",
        parameters: IdQuerySchema,

        async execute(_toolCallId, params: unknown) {
            // Kinda bloat for the unification of the structure of code base...
            if (!Value.Check(IdQuerySchema, params)) {
                const errResult = makeTypeErrToolResult(IdQuerySchema, params);
                logger.error(
                    `<queryTask/queryTaskById> tool called with invalid parameter(s): ${(errResult.content[0] as TextContent).text}`
                );
                return errResult;
            }

            try {
                const tasks = store.queryTaskById(params.id as UUID);
                return {
                    content: [
                        { type: "text", text: `Found ${tasks.length} task(s):` },
                        ...tasks.map(formatTask)
                    ],
                    details: params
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
