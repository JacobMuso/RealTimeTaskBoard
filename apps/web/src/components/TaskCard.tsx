// Owner: real-time & infra workstream.

// J. Musovic  12/29/26:  PR#10: Show task title and description

import type { Task } from "@taskboard/shared";


export function TaskCard({ task }: { task: Task }) {

  return (
  <div style={{ padding: 8, background: "white", borderRadius: 6, marginBottom: 8 }}>
    {task.title} 
    {/* Show the description if there is one */}
    {task.description && <p>{task.description}</p>}
  </div>);
  
}
