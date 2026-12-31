// J. Musovic  12/29/26:  PR#10: Load board from the API
// J. Musovic  12/31/26:  PR#12: Handle created and updated tasks
// Owner: real-time & infra workstream (Jacob).

// useState and useEffect are React "hooks": functions that give a component memory
// (useState) and let it run code after it has been drawn on screen (useEffect).
import { useEffect, useState } from "react";

// "import type" brings in types only; it disappears when the code is compiled.
// The Column type is renamed to ColumnData because the Column component below has the same name.
import type { Column as ColumnData, Task } from "@taskboard/shared";

// The API client from step 1.
import { api } from "../api/client";

// The component that draws one column.
import { Column } from "./Column";

// ID of the demo board that prisma/seed.ts creates. Hard-coded until there is a way to pick a board.
const BOARD_ID = "00000000-0000-4000-8000-000000000201";

// A component is a function that returns what to show. React calls it again (a "re-render")
// every time its state changes, so everything in this body runs many times.
export function Board() {
  // useState returns a pair: the current value and a function that changes it.
  // [columns, setColumns] unpacks that pair, like C++ structured bindings: auto [a, b] = ...
  // <ColumnData[]> is the type (an array of columns); [] is the starting value.
  // The value survives between re-renders, unlike a normal local variable.
  const [columns, setColumns] = useState<ColumnData[]>([]);

  // Every task on the board in one flat list. Each task's columnId says where it belongs.
  const [tasks, setTasks] = useState<Task[]>([]);

  // True until the request finishes. It starts as true because loading begins right away.
  const [loading, setLoading] = useState(true);

  // The error text to show, or null if nothing went wrong.
  const [error, setError] = useState<string | null>(null);

  // The function passed to useEffect runs after the first render, not during it.
  // Rendering should only work out what to show; network requests belong here.
  useEffect(() => {
    // Becomes true if this component is removed before the response arrives.
    let cancelled = false;

    // The effect function itself can't be async, because React expects it to return either
    // nothing or a cleanup function, not a promise. So the async work goes in an inner function.
    async function load() {
      try {
        // Sends GET /api/boards/<id>. "await" pauses this function until the response arrives,
        // without freezing the page. It throws an ApiError if the request fails.
        const board = await api.getBoard(BOARD_ID);

        // The component is gone, so ignore the response.
        if (cancelled) return;

        // Store the columns. This also tells React to re-render.
        setColumns(board.columns);

        // The API nests tasks inside each column. flatMap takes each column's tasks
        // and joins them into a single list.
        setTasks(board.columns.flatMap((column) => column.tasks));
      } catch (err) {
        // A caught value could be anything, so check that it's an Error before reading .message.
        // condition ? a : b works the same as in C++.
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load the board");
      } finally {
        // Runs whether the request worked or failed, so "Loading" never gets stuck on screen.
        if (!cancelled) setLoading(false);
      }
    }

    // Start loading. There's no await: the effect finishes now and load() continues on its own.
    load();

    // The returned function is the cleanup. React runs it when the component is removed,
    // a bit like a destructor.
    return () => {
      cancelled = true;
    };

    // The dependency array lists the values that should make the effect run again when they change.
    // Empty means "run once, after the first render". Leaving it out would refetch after every render.
  }, []);

  function handleTaskCreated(task: Task) {
  setTasks((current) => [...current, task]); // a new array: the old tasks plus this one
}
function handleTaskUpdated(updated: Task) {
  // For each task: if task.id === updated.id, return updated; otherwise return task
  setTasks((current) => current.map((task) => (task.id === updated.id ? updated : task))); 
}

  // Returning early shows something else while there's no board to draw.
  if (loading) return <p>Loading board…</p>;

  // role="alert" makes screen readers announce the error. {error} inserts the variable's value.
  if (error) return <p role="alert">{error}</p>;

  // This HTML-like syntax is JSX. The outer { } in style means "JavaScript here",
  // and the inner { } is an object of CSS properties. "flex" puts the columns side by side.
  return (
    <div style={{ display: "flex", gap: 16 }}>
      {/* .map() runs the function on each column and returns a new array, here of <Column> elements. */}
      {columns.map((column) => (
        <Column
          // key lets React tell the columns apart between renders. It must be unique and stable,
          // so use the ID and not the array index.
          key={column.id}
          // Props are the component's inputs, like function arguments.
          column={column}
          // .filter() returns a new array with only the tasks that belong to this column.
          tasks={tasks.filter((task) => task.columnId === column.id)}
          // Pass the callback to the column so it can call it when a new task is created.
          onTaskCreated={handleTaskCreated}
          // Pass the callback to the column so it can call it when a task is updated.
          onTaskUpdated={handleTaskUpdated}
        />
      ))}
    </div>
  );
}