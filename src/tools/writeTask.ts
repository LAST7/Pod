import { UUID } from "node:crypto";
import { randomUUID } from "node:crypto";

import { Static } from "typebox";
import { Value } from "typebox/value";
import { TextContent } from "@earendil-works/pi-ai";
import type { AgentTool } from "@earendil-works/pi-agent-core";

import { logger } from "#utils/logger.js";
import { makeTypeErrToolResult } from "#utils/toolArgParser.js";

import { IntervalTask, PointTask, Task, TaskStatus, TaskType, UndatedTask } from "#types/task.js";
import { Capture, SourceType } from "#types/capture.js";
import type { PodStore } from "#types/store.js";

import { WriteTaskSchema } from "./schemas/writeTaskSchema.js";

interface CaptureAndTask {
    capture: Capture;
    task: Task;
}
function handleParams(params: Static<typeof WriteTaskSchema>): CaptureAndTask {
    const title = params.title.trim();
    if (!title) throw new Error("A non-empty title is required for task captures.");

    const rawContent = params.rawContent.trim();
    if (!rawContent)
        throw new Error(
            "Raw content cannot be empty or whitespace for storing capture as a task. DB interaction is not performed."
        );
    const sourceType = params.sourceType ?? SourceType.Text;

    const captureId: UUID = randomUUID();
    const taskId: UUID = randomUUID();

    const description = params.description ? params.description.trim() : "";

    const createdAt = Temporal.Now.instant().toString({ fractionalSecondDigits: 3 });

    const capture: Capture = {
        id: captureId,
        rawContent,
        sourceType,
        createdAt
    };

    const taskShared = {
        id: taskId,
        title,
        description,
        status: TaskStatus.Pending,
        abandonReason: null,
        createdAt: createdAt
    };

    switch (params.type) {
        case TaskType.Interval:
            if (params.dueDate < params.startDate) {
                throw new Error(
                    "A task with due date earlier than its start date is not allowed. DB interaction is not performed."
                );
            }
            const intervalTask: IntervalTask = {
                ...taskShared,
                type: params.type,
                startDate: params.startDate,
                dueDate: params.dueDate
            };
            return { capture, task: intervalTask };

        case TaskType.Point:
            const pointTask: PointTask = {
                ...taskShared,
                type: params.type,
                dueDate: params.dueDate
            };
            return { capture, task: pointTask };

        case TaskType.Undated:
            const undatedTask: UndatedTask = {
                ...taskShared,
                type: params.type
            };
            return { capture, task: undatedTask };

        default: {
            // Compile error if TaskType ever gains a fourth member:
            const _exhaustive: never = params;
            throw new Error(
                `Unknown task type: ${(_exhaustive as Static<typeof WriteTaskSchema>).type}`
            );
        }
    }
}

export function createWriteTaskTool(store: PodStore): AgentTool<typeof WriteTaskSchema> {
    return {
        name: "write_task",
        label: "write task along with the capture to database as atomic operation.",
        description:
            "Save a task originates from the user's input to the database, along with its raw input content as a capture. Noted that calling this tool will write both a capture and a pending task.",
        parameters: WriteTaskSchema,

        async execute(_toolCallId, params: unknown) {
            if (!Value.Check(WriteTaskSchema, params)) {
                const errResult = makeTypeErrToolResult(WriteTaskSchema, params);
                logger.error(
                    `<writeTask> tool called with invalid parameter(s): ${(errResult.content[0] as TextContent).text}`
                );
                return errResult;
            }

            const { capture, task } = handleParams(params);

            logger.info(
                `[Toolcall Execution] <writeTask> starts with title=${task.title}, type=${task.type}, captureId=${capture.id}, taskId=${task.id}, sourceType=${capture.sourceType}, startDate=${task.type === TaskType.Interval ? task.startDate : null}, dueDate=${task.type !== TaskType.Undated ? task.dueDate : null}`
            );

            try {
                store.writeTaskWithCapture(capture, task);

                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Capture and task saved. Capture ID: ${capture.id}; task ID: ${task.id}, task title: ${task.title}`
                        }
                    ],
                    details: { capture, task }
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
