// Typed wrappers around the REST API. Request/response shapes come from @taskboard/shared.

// J. Musovic  12/29/26:  PR#9: Added getBoard and updateTask; ApiError keeps server error details
// Typed wrappers around the REST API. Request/response shapes come from @taskboard/shared.
import type { CreateTaskBody, MoveTaskBody, BoardDetail, UpdateTaskBody, Task } from "@taskboard/shared";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    ...init,
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new ApiError(res.status, errorData.code || "UNKNOWN_ERROR", errorData.message || "An unknown error occurred", errorData.details);
  }
  return res.json() as Promise<T>;
}

export const api = {
  createTask: (body: CreateTaskBody) =>
    request<Task>("/tasks", { method: "POST", body: JSON.stringify(body) }),
  moveTask: (id: string, body: MoveTaskBody) =>
    request<Task>(`/tasks/${id}/move`, { method: "PATCH", body: JSON.stringify(body) }),
  updateTask:(id:string, body:UpdateTaskBody) => request<Task>(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  getBoard: (id: string) => request<BoardDetail>(`/boards/${id}`)
  
  // TODO: deleteTask, invites, auth/me
};
