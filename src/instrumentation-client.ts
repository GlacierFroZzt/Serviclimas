import { initBotId } from "botid/client/core";

initBotId({
  protect: [
    { path: "/", method: "POST" },
    { path: "/resenas", method: "POST" },
    { path: "/resenas/*", method: "POST" },
    { path: "/cotizador", method: "POST" },
  ],
});
