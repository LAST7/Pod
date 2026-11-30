import { TaskStatus, TaskType } from "#types/task.js";
import { Type } from "typebox";

const dateTime = Type.String({
    format: "date-time",
    description:
        "UTC RFC 3339(fractionalSecondDigits = 3) date & time, e.g. 2024-12-31T23:59:59.999Z"
});

const targetTaskId = Type.String({
    format: "uuid",
    description: "The exact UUID of the target task to update."
});

export const GeneralUpdateSchema = Type.Object({
    targetTaskId,
    title: Type.Optional(
        Type.String({
            description: "Update task title. Leave empty to keep it unchanged."
        })
    ),
    description: Type.Optional(
        Type.String({
            description: "Update task description. Leave empty to keep it unchanged."
        })
    )
});

const status = Type.Object({
    status: Type.Union([
        Type.Literal(TaskStatus.Pending),
        Type.Literal(TaskStatus.Done),
        Type.Literal(TaskStatus.WIP),
        Type.Literal(TaskStatus.Suspend),
        Type.Literal(TaskStatus.Defer)
    ])
});

const abandon = Type.Object({
    status: Type.Literal(TaskStatus.Abandon, {
        description: "Abandon a task."
    }),
    abandonReason: Type.Optional(
        Type.String({
            description: "Reason to abandon a task. Leave empty if the user didn't provide any."
        })
    )
});

export const UpdateTaskStatusSchema = Type.Intersect([
    Type.Object({ targetTaskId }),
    Type.Union([status, abandon])
]);

const period = Type.Union([
    Type.Object({
        type: Type.Literal(TaskType.Interval, {
            description: "Set target task to type `Interval` if it is not already."
        }),
        startDate: Type.Optional(dateTime),
        dueDate: Type.Optional(dateTime)
    }),
    Type.Object({
        type: Type.Literal(TaskType.Point, {
            description: "Set target task to type `Point` if it is not already."
        }),
        dueDate: dateTime
    }),
    Type.Object({
        type: Type.Literal(TaskType.Undated, {
            description:
                "Set target task to `Undated` type if it is not already. Will erase start&due date if exists."
        })
    })
]);

const defer = Type.Optional(
    Type.Boolean({
        default: false,
        description:
            "Whether the task is being deferred. Set `true` only when the user ask to delay the task, including setting a task to type `Undated` due to inability to fulfill it on time. Defaulted to false."
    })
);

export const UpdateTaskTimeSchema = Type.Object({
    targetTaskId,
    period,
    defer
});
