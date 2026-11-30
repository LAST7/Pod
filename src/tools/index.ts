import type { AgentTool } from "@earendil-works/pi-agent-core";
import type { PodStore } from "#types/store.js";

import { createQueryTaskTool } from "./queryTask.js";
import { createQueryTaskByIdTool } from "./queryTaskById.js";
import { createQueryTaskInPeriodTool } from "./queryTaskInPeriod.js";
import { createQueryCaptureTool } from "./queryCapture.js";

import { createWriteTaskTool } from "./writeTask.js";
import { createWriteCaptureTool } from "./writeCapture.js";
import { createGetTimeTool } from "./getTime.js";
import { createUpdateTaskGeneralTool } from "./updateTask/general.js";
import { createUpdateTaskStatusTool } from "./updateTask/updateTask.js";
import { createUpdateTaskTimeTool } from "./updateTask/time.js";
import { createDeleteTaskTool } from "./deleteTask.js";

export function createTools(store: PodStore): Array<AgentTool> {
    // BAD: this is exposing the DB interface too much
    // Should expose the required functions for each tool instead of all
    const queryTaskTool: AgentTool = createQueryTaskTool(store);
    const queryTaskByIdTool: AgentTool = createQueryTaskByIdTool(store);
    const queryTaskInPeriodTool: AgentTool = createQueryTaskInPeriodTool(store);
    const queryCaptureTool: AgentTool = createQueryCaptureTool(store);
    const writeTaskTool: AgentTool = createWriteTaskTool(store);
    const writeCaptureTool: AgentTool = createWriteCaptureTool(store);

    const getTimeTool: AgentTool = createGetTimeTool();
    const updateTaskGeneralTool: AgentTool = createUpdateTaskGeneralTool(store);
    const updateTaskStatusTool: AgentTool = createUpdateTaskStatusTool(store);
    const updateTaskTimeTool: AgentTool = createUpdateTaskTimeTool(store);
    const deleteTaskTool: AgentTool = createDeleteTaskTool(store);

    return [
        queryTaskTool,
        queryTaskByIdTool,
        queryTaskInPeriodTool,
        queryCaptureTool,
        writeTaskTool,
        writeCaptureTool,
        getTimeTool,
        updateTaskGeneralTool,
        updateTaskStatusTool,
        updateTaskTimeTool,
        deleteTaskTool
    ];
}
