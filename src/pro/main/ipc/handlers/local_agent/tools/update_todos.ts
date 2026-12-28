import { z } from "zod";
import { DyadError, DyadErrorKind } from "@/errors/dyad_error";
import { ToolDefinition, AgentContext, Todo } from "./types";
import { saveTodos, deleteTodos } from "../todo_persistence";

// Models differ in how strictly they follow a tool's JSON schema. Some send
// `text`/`title` instead of `content`, numeric ids, or statuses like "done",
// "in-progress" or "todo". Normalize those instead of rejecting the whole call:
// a rejected call aborts the agent turn for a purely cosmetic mismatch.
const STATUS_ALIASES: Record<string, Todo["status"]> = {
  pending: "pending",
  todo: "pending",
  open: "pending",
  not_started: "pending",
  notstarted: "pending",
  in_progress: "in_progress",
  inprogress: "in_progress",
  "in-progress": "in_progress",
  doing: "in_progress",
  active: "in_progress",
  started: "in_progress",
  completed: "completed",
  complete: "completed",
  done: "completed",
  finished: "completed",
  closed: "completed",
};

const todoSchema = z.preprocess(
  (raw) => {
    if (!raw || typeof raw !== "object") return raw;
    const item: Record<string, unknown> = {
      ...(raw as Record<string, unknown>),
    };

    if (item.id !== undefined && typeof item.id !== "string") {
      item.id = String(item.id);
    }
    // Accept the common alternative field names for the description.
    if (item.content === undefined) {
      if (typeof item.text === "string") item.content = item.text;
      else if (typeof item.title === "string") item.content = item.title;
      else if (typeof item.description === "string") {
        item.content = item.description;
      }
    }
    if (typeof item.status === "string") {
      const key = item.status.trim().toLowerCase().replace(/\s+/g, "_");
      item.status = STATUS_ALIASES[key] ?? item.status;
    }
    return item;
  },
  z.object({
    id: z.string().describe("Unique identifier for the todo item"),
    content: z
      .string()
      .optional()
      .describe("The description/content of the todo item"),
    status: z
      .enum(["pending", "in_progress", "completed"])
      .optional()
      .describe("The current status of the todo item"),
  }),
);

const updateTodosSchema = z.object({
  // Optional so a model that omits it still succeeds. Merging is the safer
  // default: it never drops todos the user is already tracking.
  merge: z
    .boolean()
    .optional()
    .describe(
      "Whether to merge the todos with the existing todos. If true, the todos will be merged into the existing todos based on the id field. You can leave unchanged properties undefined. If false, the new todos will replace the existing todos. Defaults to true.",
    ),
  todos: z
    .array(todoSchema)
    .describe(
      "Array of todo items. When merge is true, only include todos that need updates. When merge is false, this is the complete list.",
    ),
});
const DESCRIPTION = `
### When to Use This Tool

Use proactively for:
1. Complex multi-step tasks (3+ distinct steps)
2. Non-trivial tasks requiring careful planning
3. User explicitly requests todo list
4. User provides multiple tasks (numbered/comma-separated)
5. After completing tasks - mark complete with merge=true and add follow-ups
6. When starting new tasks - mark as in_progress (ideally only one at a time)

### When NOT to Use

Skip for:
1. Single, straightforward tasks
2. Trivial tasks with no organizational benefit
3. Tasks completable in < 3 trivial steps
4. Purely conversational/informational requests
5. Avoid low-level operational actions that merely support a higher-level task, unless they are an explicit user deliverable or a meaningful investigation or verification phase.

Routine linting, testing, searching, or code examination should not become standalone todos when they merely support a higher-level task. Include testing or investigation when the user explicitly requested it or when it is necessary to describe a meaningful phase or outcome.

### Examples

<example>
User: Add dark mode toggle to settings
Assistant:
- *Creates todo list:*
1. Add state management [in_progress]
2. Implement styles
3. Create toggle component
4. Update components
- [Immediately begins working on todo 1 in the same tool call batch]
<reasoning>
Multi-step feature with dependencies.
</reasoning>
</example>

<example>
// User: Implement user registration, product catalog, shopping cart, checkout flow.
Assistant: *Creates todo list breaking down each feature into specific tasks*
<reasoning>
Multiple complex features provided as list requiring organized task management.
</reasoning>
</example>

### Task States and Management

1. **Task States:**
- pending: Not yet started
- in_progress: Currently working on
- completed: Finished successfully

2. **Task Management:**
- Update status in real-time
- Mark complete IMMEDIATELY after finishing
- Only ONE task in_progress at a time
- Complete current tasks before starting new ones

3. **Task Breakdown:**
- Create specific, actionable items
- Break complex tasks into manageable steps
- Use clear, descriptive names

4. **Parallel Todo Writes:**
- Prefer creating the first todo as in_progress
- Start working on todos by using tool calls in the same tool call batch as the todo write
- Batch todo updates with other tool calls for better latency and lower costs for the user
`;
export const updateTodosTool: ToolDefinition<
  z.infer<typeof updateTodosSchema>
> = {
  name: "update_todos",
  description: DESCRIPTION,
  inputSchema: updateTodosSchema,
  defaultConsent: "always",
  modifiesState: true,

  getConsentPreview: (args) => {
    const count = args.todos.length;
    const completed = args.todos.filter((t) => t.status === "completed").length;
    return `${completed}/${count} todos completed`;
  },

  execute: async (args, ctx: AgentContext) => {
    const merge = args.merge ?? true;
    if (merge) {
      // Merge todos based on id
      const existingTodosMap = new Map(ctx.todos.map((t) => [t.id, t]));
      for (const todo of args.todos) {
        const existing = existingTodosMap.get(todo.id);
        if (existing) {
          // Merge: only update defined properties
          existingTodosMap.set(todo.id, {
            ...existing,
            ...(todo.content !== undefined && { content: todo.content }),
            ...(todo.status !== undefined && { status: todo.status }),
          });
        } else {
          // New todo - require all fields
          if (todo.content === undefined || todo.status === undefined) {
            throw new DyadError(
              `New todo with id "${todo.id}" must have content and status defined`,
              DyadErrorKind.Validation,
            );
          }
          existingTodosMap.set(todo.id, todo as Todo);
        }
      }
      ctx.todos = Array.from(existingTodosMap.values());
    } else {
      // Replace mode: require all fields
      for (const todo of args.todos) {
        if (todo.content === undefined || todo.status === undefined) {
          throw new DyadError(
            `Todo with id "${todo.id}" must have content and status defined when merge is false`,
            DyadErrorKind.Validation,
          );
        }
      }
      ctx.todos = args.todos as Todo[];
    }

    // Send todos to renderer for UI display
    ctx.onUpdateTodos(ctx.todos);

    // Persist todos to disk so they survive across turns
    const allCompleted =
      ctx.todos.length > 0 && ctx.todos.every((t) => t.status === "completed");
    if (allCompleted || ctx.todos.length === 0) {
      await deleteTodos(ctx.dyadMetadataPath ?? ctx.appPath, ctx.chatId);
    } else {
      await saveTodos(
        ctx.dyadMetadataPath ?? ctx.appPath,
        ctx.chatId,
        ctx.todos,
      );
    }

    const completed = ctx.todos.filter((t) => t.status === "completed").length;
    const inProgressTodos = ctx.todos.filter((t) => t.status === "in_progress");
    const pendingTodos = ctx.todos.filter((t) => t.status === "pending");

    const outstandingTodos = [...inProgressTodos, ...pendingTodos];
    const outstandingList =
      outstandingTodos.length > 0
        ? `\n\nOutstanding todos:\n${outstandingTodos.map((t) => `- [${t.status}] ${t.content}`).join("\n")}`
        : "";

    return `Updated todos: ${completed} completed, ${inProgressTodos.length} in progress, ${pendingTodos.length} pending${outstandingList}`;
  },
};
