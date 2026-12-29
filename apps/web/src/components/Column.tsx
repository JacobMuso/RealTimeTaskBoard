// Owner: real-time & infra workstream.
// J. Musovic  12/29/26:  PR#10: Show the column's real tasks

import type { Column as ColumnData, Task } from "@taskboard/shared";
import { TaskCard } from "./TaskCard";

type ColumnType = {
  column: ColumnData;
  tasks: Task[];
};

export function Column({ column, tasks }: ColumnType ) {
  return (
    <section style={{ minWidth: 240, padding: 8, background: "#f3f3f3", borderRadius: 8 }}>
      <h2 style={{ fontSize: 16 }}>{column.name}</h2>
         {/* Was one hard-coded card. Now it draws one TaskCard per task. */}
      {tasks.map((task) => (
        <TaskCard key={task.id} task={task} />
      ))}
    </section>
  );
}
