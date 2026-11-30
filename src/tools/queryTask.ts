import { Value } from "typebox/value";
import { TextContent } from "@earendil-works/pi-ai";

import { logger } from "#utils/logger.js";
import { makeTypeErrToolResult } from "#utils/toolArgParser.js";
import { formatTask } from "#utils/formatTask.js";

import type { AgentTool } from "@earendil-works/pi-agent-core";
import type { PodStore } from "#types/store.js";

import { GeneralQuerySchema } from "./schemas/queryTaskSchema.js";

export function createQueryTaskTool(store: PodStore): AgentTool<typeof GeneralQuerySchema> {
    return {
        name: "query_task",
        label: "query database for tasks",
        description:
            "Inspect general stored tasks, or task dependencies using predefined read-only queries. You cannot provide SQL.",
        parameters: GeneralQuerySchema,

        async execute(_toolCallId, params: unknown) {
            if (!Value.Check(GeneralQuerySchema, params)) {
                const errResult = makeTypeErrToolResult(GeneralQuerySchema, params);
                logger.error(
                    `<queryTask/queryTaskById> tool called with invalid parameter(s): ${(errResult.content[0] as TextContent).text}`
                );
                return errResult;
            }

            logger.info(
                `[Toolcall Execution] <queryTask> starts with title=${params.title}, limit=${params.limit}, status=${params.status}`
            );

            try {
                // NOTE: id is validated as uuid by typebox
                const tasks = store.queryTasks({
                    title: params.title,
                    status: params.status,
                    limit: params.limit ?? 20
                });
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
