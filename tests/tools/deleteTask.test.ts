import { describe, expect, it, vi } from "vitest";

import { createDeleteTaskTool } from "#tools/deleteTask.js";
import type { PodStore } from "#types/store.js";

function createStore(): PodStore {
    return {
        queryTasks: vi.fn(() => []),
        queryTaskById: vi.fn(() => []),
        queryTasksInPeriod: vi.fn(() => []),
        queryCaptures: vi.fn(() => []),
        queryCaptureById: vi.fn(() => []),
        writeCapture: vi.fn(),
        writeTaskWithCapture: vi.fn(),
        updateTaskGeneral: vi.fn(),
        updateTaskStatus: vi.fn(),
        updateTaskTime: vi.fn(),
        deleteTask: vi.fn()
    };
}

describe("delete_task tool", () => {
    it("deletes the task with the supplied ID", async () => {
        const store = createStore();
        const result = await createDeleteTaskTool(store).execute("call-1", {
            id: "123e4567-e89b-12d3-a456-426614174000"
        });

        expect(store.deleteTask).toHaveBeenCalledWith("123e4567-e89b-12d3-a456-426614174000");
        expect(result.isError).not.toBe(true);
        expect(result.content[0]?.text).toContain("Target task deleted");
    });

    it("rejects invalid parameters without deleting", async () => {
        const store = createStore();
        const result = await createDeleteTaskTool(store).execute("call-1", { id: "not-a-uuid" });

        expect(result.isError).toBe(true);
        expect(store.deleteTask).not.toHaveBeenCalled();
    });
});
