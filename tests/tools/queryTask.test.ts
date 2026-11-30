import { describe, expect, it, vi } from "vitest";

import { createQueryTaskTool } from "#tools/queryTask.js";
import type { PodStore } from "#types/store.js";
import { TaskStatus, TaskType } from "#types/task.js";

function createStore(): PodStore {
    return {
        queryTasks: vi.fn(() => []),
        queryTaskById: vi.fn(() => []),
        queryTasksInPeriod: vi.fn(() => []),
        queryCaptures: vi.fn(() => []),
        queryCaptureById: vi.fn(() => []),
        writeCapture: vi.fn(),
        writeTaskWithCapture: vi.fn()
    };
}

const task = {
    id: "123e4567-e89b-12d3-a456-426614174000",
    type: TaskType.Undated,
    title: "Review tests",
    description: "Review unit tests",
    status: TaskStatus.Pending,
    createdAt: "2026-01-01T00:00:00.000Z"
};

describe("query_task tool", () => {
    it("passes supported filters and limit to the store", async () => {
        const store = createStore();
        vi.mocked(store.queryTasks).mockReturnValue([task]);

        const result = await createQueryTaskTool(store).execute("call-1", {
            title: "Review tests",
            status: TaskStatus.Pending,
            limit: 10
        });

        expect(store.queryTasks).toHaveBeenCalledWith({
            title: "Review tests",
            status: TaskStatus.Pending,
            limit: 10
        });
        expect(store.queryTaskById).not.toHaveBeenCalled();
        expect(result.content.map((item) => item.text).join("\n")).toContain("Type: undated");
    });

    it("rejects invalid parameters without querying", async () => {
        const store = createStore();
        const result = await createQueryTaskTool(store).execute("call-1", { limit: -1 });

        expect(result.isError).toBe(true);
        expect(store.queryTasks).not.toHaveBeenCalled();
    });

    it("rejects removed id and period parameters", async () => {
        const store = createStore();
        const tool = createQueryTaskTool(store);

        const idResult = await tool.execute("call-1", { id: task.id });
        const periodResult = await tool.execute("call-2", { before: "2026-01-01T00:00:00.000Z" });

        expect(idResult.isError).toBe(true);
        expect(periodResult.isError).toBe(true);
        expect(store.queryTasks).not.toHaveBeenCalled();
    });

    it("returns store failures as tool errors", async () => {
        const store = createStore();
        vi.mocked(store.queryTasks).mockImplementation(() => {
            throw new Error("database is closed");
        });

        const result = await createQueryTaskTool(store).execute("call-1", {});

        expect(result.isError).toBe(true);
        expect(result.content[0]?.text).toContain("database is closed");
    });
});
