import { Board } from "../components/Board";

export function BoardPage() {
  return (
    <main style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1>RealTimeTaskBoard</h1>
      <Board />
    </main>
  );
}
