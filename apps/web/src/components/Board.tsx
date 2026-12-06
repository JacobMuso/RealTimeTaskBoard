// Owner: real-time & infra workstream.
import { Column } from "./Column";

export function Board() {
  // TODO: load board via api, subscribe to /ws events, drag and drop
  return (
    <div style={{ display: "flex", gap: 16 }}>
      <Column name="To do" />
      <Column name="In progress" />
      <Column name="Done" />
    </div>
  );
}
