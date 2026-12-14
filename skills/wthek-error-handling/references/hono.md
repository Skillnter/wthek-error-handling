# Hono with @wthek/hono-middleware

Hono 4 on Node.js 18 or later, Bun, Deno and Cloudflare Workers.

```bash
npm install @wthek/hono-middleware http-error-kit
```

## Setup

```typescript
import { Hono } from "hono";
import {
  KitHonoMiddleware,
  KitHonoNotFoundHandler,
} from "@wthek/hono-middleware";
import { NotFoundError } from "http-error-kit";

const app = new Hono();

// Before the routes: every error, then unknown routes
KitHonoMiddleware(app, { log: true, handleUnknownErrors: true });
app.notFound(KitHonoNotFoundHandler());

app.get("/users/:id", (c) => {
  throw new NotFoundError(`User ${c.req.param("id")} not found`);
});

// Bun, Deno and Cloudflare Workers serve the default export
export default app;
```

On Node.js, serve it with `@hono/node-server`:

```typescript
import { serve } from "@hono/node-server";
import { Hono } from "hono";

declare const app: Hono;

serve({ fetch: app.fetch, port: 3000 });
```

Call `KitHonoMiddleware(app)` before defining routes. It also catches thrown values that aren't `Error`s. `app.onError(KitHonoErrorHandler(opts))` registers only the error handler; prefer `KitHonoMiddleware`. Both accept a typed app, `Hono<{ Bindings: ...; Variables: ... }>`.

## Request bodies and validation

`c.req.json()` throws a plain `SyntaxError` for a malformed body, which the handler can't tell from a bug and answers with a 500. Read the body through a helper that throws a `BadRequestError`, and parse it with a helper that throws through the transformer ([valibot.md](./valibot.md)):

```typescript
import { Hono, type Context } from "hono";
import * as v from "valibot";
import { KitValibotTransformer } from "@wthek/valibot-transformer";
import { KitHonoMiddleware } from "@wthek/hono-middleware";
import { BadRequestError } from "http-error-kit";
import { CREATED } from "http-response-status-code";

async function readJson(c: Context): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    throw new BadRequestError("Request body is not valid JSON");
  }
}

const CreateUser = v.object({
  name: v.pipe(v.string(), v.minLength(1)),
  age: v.pipe(v.number(), v.integer(), v.minValue(18)),
});

function parseCreateUser(data: unknown) {
  try {
    return v.parse(CreateUser, data);
  } catch (err) {
    KitValibotTransformer(err);
  }
}

const app = new Hono();
KitHonoMiddleware(app, { handleUnknownErrors: true });

app.post("/users", async (c) =>
  Response.json(parseCreateUser(await readJson(c)), { status: CREATED }),
);
```

Hono types `c.json()`'s status as a union of literals, and the constants are typed `number`, so return a standard `Response` when the status is a constant.

## Options

| Option                | Type                                                | Default | Effect                                                                         |
| --------------------- | --------------------------------------------------- | ------- | ------------------------------------------------------------------------------ |
| `handleUnknownErrors` | `boolean`                                           | `false` | Unknown errors get a 500 in the kit's format; `HTTPException` keeps its status |
| `log`                 | `boolean \| ((error: unknown, c: Context) => void)` | `false` | `true` logs with `console.error`; a function receives the original error       |

## What the handler does

- Kit errors: their status, headers and body. Headers set earlier with `c.header()` (CORS) are kept.
- `HTTPException`: its own status. With `handleUnknownErrors`, in the kit's format; a 5xx keeps only its status phrase. An `HTTPException` built with a `res` is sent as that response.
- Other errors: 500. With `handleUnknownErrors` in the kit's format, otherwise the text "Internal Server Error".
