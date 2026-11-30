import { Type } from "typebox";

export const DeleteTaskSchema = Type.Object({
    id: Type.String({
        format: "uuid",
        description: "The target task to delete. Task dependencies are not checked for now."
    })
});
