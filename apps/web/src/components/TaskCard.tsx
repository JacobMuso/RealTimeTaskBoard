// Owner: real-time & infra workstream.

// J. Musovic  12/29/26:  PR#10: Show task title and description
// J. Musovic  12/31/26:  PR#12: Added Edit button and edit form

import type { Task } from "@taskboard/shared";
import { useState } from "react";
import { EditTaskForm } from "./EditTaskForm";

type TaskCardProps = {
  task: Task;
  onTaskUpdated: (task: Task) => void;
};


export function TaskCard({ task, onTaskUpdated }: TaskCardProps) {
const [editing, setEditing] = useState(false); // each card remembers whether it's being edited

  return (
  <div style={{ padding: 8, background: "white", borderRadius: 6, marginBottom: 8 }}>
    {editing ? (
      <EditTaskForm task={task} onTaskUpdated={onTaskUpdated} onClose={() => setEditing(false)} />
    ) : (
      <>
        {task.title} 
        {/* Show the description if there is one */}
        {task.description && <p>{task.description}</p>}
        <button type="button" onClick={() => setEditing(true)}>Edit</button>
      </>
    )}
  </div>);
  
}
