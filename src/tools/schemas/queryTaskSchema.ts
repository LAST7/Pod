import { TaskStatus } from "#types/task.js";
import { Type } from "typebox";

export const GeneralQuerySchema = Type.Object(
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

export const IdQuerySchema = Type.Object({
    id: Type.String({
        format: "uuid",
        description: "The exact UUID of the target task."
    })
});



export const PeriodQuerySchema = Type.Object({
    limit: Type.Optional(
        Type.Integer({
            minimum: 1,
            maximum: 500,
            default: 100,
            description: "Maximum return results, default to 100, maximum 500."
        })
    ),
    start: Type.String({
        format: "date-time",
        description:
            "The starting point of the period where the required tasks are still active(not dued)."
    }),
    end: Type.String({
        format: "date-time",
        description: "The ending point of the period where the required tasks are started already."
    })
});

