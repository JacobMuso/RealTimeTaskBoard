import "./env.js"; // must be first: loads .env before other modules read process.env
import { createAppServer } from "./app.js";

const server = createAppServer();
const port = Number(process.env.PORT ?? 4000);
server.listen(port, () => console.log(`API listening on :${port}`));
