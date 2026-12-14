// Hono 4 on Node.js, Valibot. On Bun, Deno or Workers, export the app instead of calling serve().
// npm install hono @hono/node-server valibot @wthek/hono-middleware @wthek/valibot-transformer http-error-kit http-response-status-code
import { serve } from "@hono/node-server";
import { Hono, type Context } from "hono";
import * as v from "valibot";
import {
  KitHonoMiddleware,
  KitHonoNotFoundHandler,
} from "@wthek/hono-middleware";
import { KitValibotTransformer } from "@wthek/valibot-transformer";
import { BadRequestError, NotFoundError } from "http-error-kit";
import { CREATED } from "http-response-status-code";

const CreateUser = v.object({
  name: v.pipe(v.string(), v.minLength(1)),
  age: v.pipe(v.number(), v.integer(), v.minValue(18)),
});

// Invalid input becomes a 400 with the issues, sent by the error handler
function parseCreateUser(data: unknown) {
  try {
    return v.parse(CreateUser, data);
  } catch (err) {
    KitValibotTransformer(err);
  }
}

// c.req.json() throws a plain SyntaxError, which would be answered as a 500
async function readJson(c: Context): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    throw new BadRequestError("Request body is not valid JSON");
  }
}

const users = new Map<string, v.InferOutput<typeof CreateUser>>();

const app = new Hono();

// Before the routes: every error, then unknown routes
KitHonoMiddleware(app, { log: true, handleUnknownErrors: true });
app.notFound(KitHonoNotFoundHandler());

app.get("/users/:id", (c) => {
  const user = users.get(c.req.param("id"));
  if (!user) throw new NotFoundError(`User ${c.req.param("id")} not found`);
  return c.json(user);
});

app.post("/users", async (c) => {
  const user = parseCreateUser(await readJson(c));
  const id = String(users.size + 1);
  users.set(id, user);
  // c.json() only takes literal statuses; Response.json() takes the constant
  return Response.json({ id, ...user }, { status: CREATED });
});

serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) });
