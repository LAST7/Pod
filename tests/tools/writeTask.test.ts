import { describe, expect, it, vi } from "vitest";

import { createWriteTaskTool } from "#tools/writeTask.js";
import { TaskStatus, TaskType } from "#types/task.js";
import { SourceType } from "#types/capture.js";
import type { PodStore } from "#types/store.js";

const UTC_MILLIS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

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

const common = {
    rawContent: "  I should file the report.  ",
    title: "File the report",
    description: " Prepare and file the report "
};

describe("write_task tool", () => {
    it("creates an interval task and linked capture", async () => {
        const store = createStore();
        const result = await createWriteTaskTool(store).execute("call-1", {
            ...common,
            type: TaskType.Interval,
            startDate: "2026-02-09T09:00:00.000Z",
            dueDate: "2026-02-10T12:00:00.000Z"
        });

        expect(store.writeTaskWithCapture).toHaveBeenCalledOnce();
        const [capture, task] = vi.mocked(store.writeTaskWithCapture).mock.calls[0]!;
        expect(capture).toMatchObject({
            rawContent: "I should file the report.",
            sourceType: SourceType.Text,
            createdAt: expect.stringMatching(UTC_MILLIS)
        });
        expect(task).toMatchObject({
            type: TaskType.Interval,
            title: "File the report",
            description: "Prepare and file the report",
            status: TaskStatus.Pending,
            startDate: "2026-02-09T09:00:00.000Z",
            dueDate: "2026-02-10T12:00:00.000Z",
            createdAt: capture.createdAt
        });
        expect(result.isError).not.toBe(true);
    });

    it("creates a point task with only a due date", async () => {
        const store = createStore();
        const result = await createWriteTaskTool(store).execute("call-1", {
            ...common,
            type: TaskType.Point,
            dueDate: "2026-02-10T12:00:00.000Z"
        });

        const [capture, task] = vi.mocked(store.writeTaskWithCapture).mock.calls[0]!;
        expect(task).toMatchObject({
            type: TaskType.Point,
            dueDate: "2026-02-10T12:00:00.000Z",
            createdAt: capture.createdAt
        });
        expect(result.isError).not.toBe(true);
    });

    it("creates an undated task without date properties", async () => {
        const store = createStore();
        const result = await createWriteTaskTool(store).execute("call-1", {
            ...common,
            type: TaskType.Undated
        });

        const [capture, task] = vi.mocked(store.writeTaskWithCapture).mock.calls[0]!;
        expect(task).toMatchObject({ type: TaskType.Undated, createdAt: capture.createdAt });
        expect(task).not.toHaveProperty("startDate");
        expect(task).not.toHaveProperty("dueDate");
        expect(result.isError).not.toBe(true);
    });

    it("rejects malformed input without calling the store", async () => {
        const store = createStore();
        const result = await createWriteTaskTool(store).execute("call-1", {
            ...common,
            type: TaskType.Point
        });

        expect(result.isError).toBe(true);
        expect(store.writeTaskWithCapture).not.toHaveBeenCalled();
    });

    it("rejects whitespace-only capture and task titles", async () => {
        const store = createStore();
        const tool = createWriteTaskTool(store);
        const valid = { ...common, type: TaskType.Undated };

        await expect(tool.execute("call-1", { ...valid, rawContent: "   " })).rejects.toThrow(
            /raw content/i
        );
        await expect(tool.execute("call-2", { ...valid, title: "   " })).rejects.toThrow(/title/i);
        expect(store.writeTaskWithCapture).not.toHaveBeenCalled();
    });

    it("returns a tool error when the store write fails", async () => {
        const store = createStore();
        vi.mocked(store.writeTaskWithCapture).mockImplementation(() => {
            throw new Error("write failed");
        });

        const result = await createWriteTaskTool(store).execute("call-1", {
            ...common,
            type: TaskType.Undated
        });
        expect(result.isError).toBe(true);
        expect(result.content[0]?.text).toContain("write failed");
    });
});
