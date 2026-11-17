import { UUID } from "node:crypto";

import { Type } from "typebox";
import { Value } from "typebox/value";
import { TextContent } from "@earendil-works/pi-ai";

import { logger } from "#utils/logger.js";
import { formatTask } from "#utils/query.js";
import { makeTypeErrToolResult } from "#utils/toolArgParser.js";

import { PodStore } from "#types/store.js";
import { AgentTool } from "@earendil-works/pi-agent-core";

const QuerySchema = Type.Object({
    id: Type.String({
        format: "uuid",
        description: "The exact UUID of the target task."
    })
});

export function createQueryTaskByIdTool(store: PodStore): AgentTool<typeof QuerySchema> {
    return {
        name: "query_task_by_id",
        label: "query database for tasks by the exact UUID",
        description: "Get one specific task from database by providing the exact UUID of it.",
        parameters: QuerySchema,

        async execute(_toolCallId, params: unknown) {
            // Kinda bloat for the unification of the structure of code base...
            if (!Value.Check(QuerySchema, params)) {
                const errResult = makeTypeErrToolResult(QuerySchema, params);
                logger.error(
                    `<queryTask/queryTaskById> tool called with invalid parameter(s): ${(errResult.content[0] as TextContent).text}`
                );
                return errResult;
            }

            const { id } = params;

            try {
                const tasks = store.queryTaskById(id as UUID);
                return {
                    content: [
                        { type: "text", text: `Found ${tasks.length} task(s):` },
                        ...tasks.map(formatTask)
                    ],
                    details: { id }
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
