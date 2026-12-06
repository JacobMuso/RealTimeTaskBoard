// Owner: real-time & infra workstream.
import { TaskCard } from "./TaskCard";

export function Column({ name }: { name: string }) {
  return (
    <section style={{ minWidth: 240, padding: 8, background: "#f3f3f3", borderRadius: 8 }}>
      <h2 style={{ fontSize: 16 }}>{name}</h2>
      <TaskCard title="Placeholder task" />
    </section>
  );
}
