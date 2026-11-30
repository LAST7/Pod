import { AgentTool } from "@earendil-works/pi-agent-core";
import { TextContent } from "@earendil-works/pi-ai";
import { Value } from "typebox/value";

import { makeTypeErrToolResult } from "#utils/toolArgParser.js";
import { logger } from "#utils/logger.js";
import { formatTask } from "#utils/formatTask.js";

import type { PodStore } from "#types/store.js";

import { PeriodQuerySchema } from "./schemas/queryTaskSchema.js";

// TODO: need to fit into three types of tasks
export function createQueryTaskInPeriodTool(store: PodStore): AgentTool<typeof PeriodQuerySchema> {
    return {
        name: "query_task_in_period",
        label: "query database for tasks",
        description:
            "Inspect stored tasks, using predefined read-only queries. You cannot provide SQL. This tool finds the tasks that dues after the `start` and starts before the `end`. It provides two queries to include tasks that have a `null` start/due date. Noted that at least one of the period boundaries(`start` and `end`) should be provided.",
        parameters: PeriodQuerySchema,

        async execute(_toolCallId, params: unknown) {
            if (!Value.Check(PeriodQuerySchema, params)) {
                const errResult = makeTypeErrToolResult(PeriodQuerySchema, params);
                logger.error(
                    `<queryTaskInPeriod> tool called with invalid parameter(s): ${(errResult.content[0] as TextContent).text}`
                );
                return errResult;
            }

            logger.info(
                `[Toolcall Execution] <queryTaskInPeriod> starts with start=${params.start}, end=${params.end}, limit=${params.limit}.`
            );

            try {
                const tasks = store.queryTasksInPeriod({
                    start: params.start,
                    end: params.end,
                    limit: params.limit ?? 100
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
