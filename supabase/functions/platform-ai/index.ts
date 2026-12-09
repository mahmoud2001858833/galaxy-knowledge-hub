// One Edge Function for the four connected platforms (future / mudam / khuta / bayan .afaqalilm.com).
// They share this single function because the project is at its plan's function limit; each route
// keeps its own file and its own rules:
//
//   POST /platform-ai          → ai.ts            the platforms' AI (signed-in users, daily limit per app)
//   POST /platform-ai/sso      → sso.ts           one-time login token for a platform return URL
//   POST /platform-ai/mudam    → mudam/handler.ts مُدام's own AI gateway (ideate/develop/image/chat/…)
//
// All three refuse browser calls from foreign sites (_shared/platform-guard.ts).
import { handleAi } from "./ai.ts";
import { handleSso } from "./sso.ts";
import { handleMudam } from "./mudam/handler.ts";
import { jsonResponse } from "../_shared/platform-guard.ts";

Deno.serve((req: Request) => {
  // the path arrives as /platform-ai[/route] (or /functions/v1/platform-ai[/route] locally)
  const route = /\/platform-ai(?:\/([a-z-]+))?\/?$/.exec(new URL(req.url).pathname)?.[1] ?? "";
  if (route === "") return handleAi(req);
  if (route === "sso") return handleSso(req);
  if (route === "mudam") return handleMudam(req);
  return Promise.resolve(jsonResponse(req, 404, { error: "مسار غير معروف" }));
});
