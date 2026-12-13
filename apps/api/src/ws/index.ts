// Owner: real-time & infra workstream.
import type { Server } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import { ClientEvent, type ServerEvent } from "@taskboard/shared";

const rooms = new Map<string, Set<WebSocket>>();

export function broadcast(boardId: string, event: ServerEvent) {
  const payload = JSON.stringify(event);
  for (const socket of rooms.get(boardId) ?? []) socket.send(payload);
}

export function attachWebSocketServer(server: Server) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (socket) => {
    // TODO: authenticate the connection (shared work with auth workstream, week 5)
    socket.on("message", (raw) => {
      // A malformed message must not crash the server: JSON.parse throws on bad input,
      // and an exception thrown inside this event handler would stop the whole process.
      let message: unknown;
      try {
        message = JSON.parse(raw.toString());
      } catch {
        return;
      }
      const parsed = ClientEvent.safeParse(message);
      if (!parsed.success) return;
      const { type, boardId } = parsed.data;
      if (type === "board.join") {
        if (!rooms.has(boardId)) rooms.set(boardId, new Set());
        rooms.get(boardId)!.add(socket);
      } else {
        rooms.get(boardId)?.delete(socket);
      }
      // TODO: presence events
    });
    socket.on("close", () => {
      for (const members of rooms.values()) members.delete(socket);
    });
  });
}
