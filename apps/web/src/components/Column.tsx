// Owner: real-time & infra workstream.
// J. Musovic  12/29/26:  PR#10: Show the column's real tasks
// J. Musovic  12/31/26:  PR#12: Added the add-task form; pass update callback to TaskCard


import type { Column as ColumnData, Task } from "@taskboard/shared";
import { TaskCard } from "./TaskCard";

import { AddTaskForm } from "./AddTaskForm";

type ColumnType = {
  column: ColumnData;
  tasks: Task[];
  onTaskCreated: (task: Task) => void
  onTaskUpdated: (task: Task) => void
};

export function Column({ column, tasks, onTaskCreated,onTaskUpdated }: ColumnType ) {
  return (
    <section style={{ minWidth: 240, padding: 8, background: "#f3f3f3", borderRadius: 8 }}>
      <h2 style={{ fontSize: 16 }}>{column.name}</h2>
         {/* Was one hard-coded card. Now it draws one TaskCard per task. */}
      {tasks.map((task) => (
        <TaskCard key={task.id} task={task} onTaskUpdated={onTaskUpdated} />
      ))}
      <AddTaskForm columnId={column.id} onTaskCreated={onTaskCreated} />
    </section>
  );
}
