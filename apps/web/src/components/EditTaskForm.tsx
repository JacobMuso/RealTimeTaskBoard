// EditTaskForm.tsx
// Owner: real-time & infra workstream (Jacob).
// J. Musovic  12/31/26:  PR#12: Added edit form with version conflict message
import { useState, type FormEvent } from "react";
import type { Task } from "@taskboard/shared";
import { api, ApiError } from "../api/client";

type EditTaskFormProps = {
  task: Task;
  onTaskUpdated: (task: Task) => void;
  onClose: () => void;
};

export function EditTaskForm({ task, onTaskUpdated, onClose }: EditTaskFormProps) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError(null);

    try {
      
   // call api.updateTask with the task's id and an UpdateTaskBody containing the title, description, and version.
    // If it succeeds, call onTaskUpdated with the updated task and onClose to close the form.
    // If it fails with a 409, call onTaskUpdated with the current task from the error details,
    // and setError to a message that tells the user what happened.
    // If it fails for any other reason, setError to a generic message.
    //updated here gets the updated task from the API, which includes the new version number.
    const updated = await api.updateTask(task.id, {
    title: title.trim(),
    description: description.trim() || null,
    version: task.version,
    });
      onTaskUpdated(updated);
      onClose();
    }
     catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        const { current } = err.details as { current: Task };
        onTaskUpdated(current); // gives this form the new version number
        setError(`Someone else changed this to "${current.title}". Save again to overwrite it, or cancel.`);
      } else {
        setError(err instanceof Error ? err.message : "Could not save the task");
      }
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        aria-label="Title"
        maxLength={200}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
        <textarea
        aria-label="Description"
        maxLength={1000}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <button type="submit" disabled={saving}>Save</button>
      <button type="button" onClick={onClose}>Cancel</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}