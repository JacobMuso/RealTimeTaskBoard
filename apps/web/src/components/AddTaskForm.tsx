//AddTaskForm.tsx
//real-time & infra workstream (Jacob)
// J. Musovic  12/31/26:  PR#12: Added form to create tasks
import { useState, type FormEvent } from "react";
import type { Task } from "@taskboard/shared";
import { api } from "../api/client";

type AddTaskFormProps = {
  columnId: string;
  onTaskCreated: (task: Task) => void; // a callback, like std::function<void(Task)>
};

export function AddTaskForm({ columnId, onTaskCreated }: AddTaskFormProps) {
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault(); // stops the browser reloading the page
    const trimmed = title.trim(); 
    if (!trimmed) return;
    setSaving(true); 
    setError(null);
    try {
        const task = await api.createTask({ title: trimmed, description: null, columnId });
    //      give task to onTaskCreated, then clear the input with setTitle("")
        onTaskCreated(task);
        setTitle("");
    }
    catch (err) { setError(err instanceof Error ? err.message : "Failed to create task"); }   
    finally { setSaving(false); }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        aria-label="New task title"
        placeholder="Add a task"
        maxLength={200}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <button type="submit" disabled={saving}>Add</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}