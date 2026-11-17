import { Static, Type } from "typebox";
import { Value } from "typebox/value";
import { TextContent } from "@earendil-works/pi-ai";

import { logger } from "#utils/logger.js";
import { makeTypeErrToolResult } from "#utils/toolArgParser.js";
import { formatTask } from "#utils/query.js";

import { type QueryTaskOptions, TaskStatus } from "#types/task.js";
import type { AgentTool } from "@earendil-works/pi-agent-core";
import type { PodStore } from "#types/store.js";

const QuerySchema = Type.Object(
    {
        title: Type.Optional(
            Type.String({
                // TODO: fuzzy find by task title
                description: "The exact title of a task. Fuzzy finding not supported yet."
            })
        ),
        status: Type.Optional(
            Type.Enum(TaskStatus, {
                description: "Status of the target task, leave it empty for any status."
            })
        ),
        limit: Type.Optional(
            Type.Integer({
                minimum: 1,
                maximum: 100,
                default: 20,
                description: "Maximum return results, default to 20, maximum 100."
            })
        )
    },
    {
        additionalProperties: false
    }
);

function handleParams(params: Static<typeof QuerySchema>): QueryTaskOptions {
    const title = params.title;
    const limit = params.limit ?? 20;
    const status = params.status;

    return {
        title,
        status,
        limit
    };
}

export function createQueryTaskTool(store: PodStore): AgentTool<typeof QuerySchema> {
    return {
        name: "query_task",
        label: "query database for tasks",
        description:
            "Inspect general stored tasks, or task dependencies using predefined read-only queries. You cannot provide SQL.",
        parameters: QuerySchema,

        async execute(_toolCallId, params: unknown) {
            if (!Value.Check(QuerySchema, params)) {
                const errResult = makeTypeErrToolResult(QuerySchema, params);
                logger.error(
                    `<queryTask/queryTaskById> tool called with invalid parameter(s): ${(errResult.content[0] as TextContent).text}`
                );
                return errResult;
            }

            const queryOptions = handleParams(params);

            logger.info(
                `[Toolcall Execution] <queryTask> starts with title=${queryOptions.title}, limit=${queryOptions.limit}, status=${queryOptions.status}`
            );

            try {
                // NOTE: id is validated as uuid by typebox
                const tasks = store.queryTasks(queryOptions);
                return {
                    content: [
                        { type: "text", text: `Found ${tasks.length} task(s):` },
                        ...tasks.map(formatTask)
                    ],
                    details: queryOptions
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
