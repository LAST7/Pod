import { SourceType } from "#types/capture.js";
import { TaskType } from "#types/task.js";
import { Type } from "typebox";

const writeShared = {
    rawContent: Type.String({
        minLength: 1,
        description: "The user's original text. Preserve it without rewriting."
    }),
    sourceType: Type.Optional(
        Type.Enum(SourceType, { minLength: 1, description: "Capture source, defaults to text." })
    ),
    title: Type.String({
        minLength: 1,
        description:
            "LLM-summarized task title. Should not contain specific info like date and time."
    }),
    description: Type.Optional(
        Type.String({
            minLength: 1,
            description:
                "LLM-summarized task description. Must originate from the user's input. Should not contain specific info like date and time."
        })
    )
};

const dateTime = Type.String({
    format: "date-time",
    description:
        "UTC RFC 3339(fractionalSecondDigits = 3) date & time, e.g. 2024-12-31T23:59:59.999Z"
});

export const WriteTaskSchema = Type.Union([
    Type.Object(
        {
            ...writeShared,
            type: Type.Literal(TaskType.Interval),
            startDate: dateTime,
            dueDate: dateTime
        },
        {
            description: "Task at a single moment. Requires 'dueDate'; never provide 'startDate'."
        }
    ),
    Type.Object(
        {
            ...writeShared,
            type: Type.Literal(TaskType.Point),
            dueDate: dateTime
        },
        {
            additionalProperties: false,
            description: "Task spanning a range. Requires both 'startDate' and 'dueDate'."
        }
    ),
    Type.Object(
        {
            ...writeShared,
            type: Type.Literal(TaskType.Undated)
        },
        {
            additionalProperties: false,
            description: "tasks with no dates. Omit 'startDate' and 'dueDate'."
        }
    )
]);


