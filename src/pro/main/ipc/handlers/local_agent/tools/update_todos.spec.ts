import { describe, expect, it } from "vitest";

import { updateTodosTool } from "./update_todos";

const makeCtx = () => ({
  todos: [] as { id: string; content?: string; status?: string }[],
  appPath: "E:/tmp/app",
  chatId: 1,
  onUpdateTodos: () => {},
});

const parse = (value: unknown) =>
  updateTodosTool.inputSchema.parse(value) as {
    merge?: boolean;
    todos: { id: string; content?: string; status?: string }[];
  };

describe("updateTodosTool", () => {
  it("allows testing and investigation when they are meaningful tasks", () => {
    expect(updateTodosTool.description).toContain(
      "when they merely support a higher-level task",
    );
    expect(updateTodosTool.description).toContain(
      "when the user explicitly requested it",
    );
    expect(updateTodosTool.description).not.toContain(
      "NEVER INCLUDE THESE IN TODOS",
    );
  });

  it("accepts a call that omits merge and defaults to merging", async () => {
    const args = parse({
      todos: [{ id: "1", content: "Do a thing", status: "pending" }],
    });
    expect(args.merge).toBeUndefined();

    const ctx = makeCtx();
    // Must not throw even though `merge` was omitted.
    await updateTodosTool.execute(args as never, ctx as never);
    expect(ctx.todos).toHaveLength(1);
    expect(ctx.todos[0]).toMatchObject({ id: "1", status: "pending" });
  });

  it("normalizes common status aliases and text/title field names", () => {
    const args = parse({
      merge: false,
      todos: [
        { id: 7, text: "Write tests", status: "in-progress" },
        { id: "8", title: "Ship it", status: "Done" },
        { id: "9", description: "Review", status: "TODO" },
      ],
    });
    expect(args.todos.map((t) => t.id)).toEqual(["7", "8", "9"]);
    expect(args.todos.map((t) => t.content)).toEqual([
      "Write tests",
      "Ship it",
      "Review",
    ]);
    expect(args.todos.map((t) => t.status)).toEqual([
      "in_progress",
      "completed",
      "pending",
    ]);
  });
});
