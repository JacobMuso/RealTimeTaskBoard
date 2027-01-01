// boardSocket.ts
// Owner: real-time & infra workstream (Jacob).
// J. Musovic  1/1/27:  PR#13: Added WebSocket connection for live board updates

// ServerEvent: messages the server sends us. ClientEvent: messages we send the server.
// ServerEvent has no "type" in front because we need the real Zod schema while the app
// runs, to check messages. ClientEvent is only used as a type.
import { ServerEvent, type ClientEvent } from "@taskboard/shared";

// Connects to one board's live updates.
//   boardId: which board to listen to
//   onEvent: a function to call for each change, like std::function<void(ServerEvent)>
// Returns a function that disconnects.
export function connectToBoard(boardId: string, onEvent: (event: ServerEvent) => void) {
  // WebSocket addresses start with ws://, or wss:// when the page uses https (encrypted).
  // Locally this is "ws"; once deployed to AWS with https it will be "wss".
  const protocol = window.location.protocol === "https:" ? "wss" : "ws";

  // window.location.host is the address of the page, e.g. localhost:5173.
  // Vite forwards /ws to the API on port 4000. This line starts connecting but doesn't wait.
  const socket = new WebSocket(`${protocol}://${window.location.host}/ws`);

  // Runs once, when the connection is ready. We can't send anything before that.
  socket.addEventListener("open", () => {
    // Tell the server which board we're viewing, so it adds us to that board's room.
    // The ClientEvent type makes the compiler check that the message matches the contract.
    const join: ClientEvent = { type: "board.join", boardId };

    // A WebSocket sends text, so turn the object into a JSON string first.
    socket.send(JSON.stringify(join));
  });

  // Runs every time the server sends us something.
  socket.addEventListener("message", (message) => {
    // message.data is the text. JSON.parse turns it back into an object, and safeParse
    // checks that it's an event we know. safeParse reports a problem instead of throwing.
    const parsed = ServerEvent.safeParse(JSON.parse(message.data));

    // Pass valid events to whoever called connectToBoard (Board, in step 3). Ignore the rest.
    if (parsed.success) onEvent(parsed.data);
  });

  // Return a function that closes the connection. It isn't called here: React calls it
  // later, when the board is removed from the page, a bit like a destructor.
  return () => socket.close();
}