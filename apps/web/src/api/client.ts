// Typed wrappers around the REST API. Request/response shapes come from @taskboard/shared.
import type { CreateTaskBody, MoveTaskBody, Task } from "@taskboard/shared";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    ...init,
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const api = {
  createTask: (body: CreateTaskBody) =>
    request<Task>("/tasks", { method: "POST", body: JSON.stringify(body) }),
  moveTask: (id: string, body: MoveTaskBody) =>
    request<Task>(`/tasks/${id}/move`, { method: "PATCH", body: JSON.stringify(body) }),
  // TODO: getBoard, updateTask, deleteTask, invites, auth/me
};
