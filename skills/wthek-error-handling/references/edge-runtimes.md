# Next.js, Cloudflare Workers, Elysia and Oak

## Next.js with @wthek/next-error-handler

Next.js 13.2 to 16 (route handlers 13.2+, server actions 13.4+), on the Node.js and Edge runtimes.

```bash
npm install @wthek/next-error-handler http-error-kit
```

Next.js has no global error middleware: wrap each route handler export and each server action.

### Route handlers

```typescript
// app/api/users/[id]/route.ts
import { KitNextRouteHandler } from "@wthek/next-error-handler";
import { NotFoundError } from "http-error-kit";

export const GET = KitNextRouteHandler(
  async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    throw new NotFoundError(`User ${id} not found`);
  },
  { log: true, handleUnknownErrors: true },
);
```

On Next.js 13 and 14, `params` is a plain object: `{ params }: { params: { id: string } }`.

### Unknown API routes

A catch-all route answers unknown API paths with the kit's 404 instead of Next's HTML page:

```typescript
// app/api/[...path]/route.ts
import { KitNextNotFoundHandler } from "@wthek/next-error-handler";

const notFound = KitNextNotFoundHandler();
export {
  notFound as GET,
  notFound as POST,
  notFound as PUT,
  notFound as PATCH,
  notFound as DELETE,
};
```

### Server actions

A wrapped action returns `{ ok: true, data }` or `{ ok: false, statusCode, error }`, where `error` is the error's body. Next.js would otherwise replace the error with a generic message in production.

```typescript
// app/users/actions.ts
"use server";
import { KitNextServerAction } from "@wthek/next-error-handler";
import { NotFoundError } from "http-error-kit";

export const deleteUser = KitNextServerAction(
  async (id: string) => {
    throw new NotFoundError(`User ${id} not found`);
  },
  { log: true, handleUnknownErrors: true },
);
```

`redirect()`, `permanentRedirect()`, `notFound()`, `forbidden()` and `unauthorized()` keep working inside both wrappers and are never logged.

### Request bodies

`await req.json()` throws a plain `SyntaxError` for a malformed body, which is answered as a 500. Read bodies through a helper that throws a `BadRequestError`; the same applies on Workers and Hono:

```typescript
import { BadRequestError } from "http-error-kit";

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new BadRequestError("Request body is not valid JSON");
  }
}
```

### Without a wrapper

`KitNextErrorResponse(error, options?, req?)` returns the `Response` for an error, for code that can't be wrapped:

```typescript
// app/api/health/route.ts
import { KitNextErrorResponse } from "@wthek/next-error-handler";
import { ServiceUnavailableError } from "http-error-kit";

declare function databaseIsUp(): Promise<boolean>;

export async function GET(req: Request) {
  try {
    if (!(await databaseIsUp())) {
      throw new ServiceUnavailableError("Database down").setHeader(
        "Retry-After",
        "30",
      );
    }
    return Response.json({ ok: true });
  } catch (err) {
    return KitNextErrorResponse(err, { handleUnknownErrors: true }, req);
  }
}
```

## Cloudflare Workers with @wthek/workers-middleware

Workers, Pages Functions, or any Fetch API runtime.

```bash
npm install @wthek/workers-middleware http-error-kit
```

```typescript
import {
  KitWorkersMiddleware,
  KitWorkersNotFoundHandler,
} from "@wthek/workers-middleware";
import { NotFoundError } from "http-error-kit";

const notFound = KitWorkersNotFoundHandler();

export default {
  fetch: KitWorkersMiddleware(
    async (request: Request) => {
      const { pathname } = new URL(request.url);
      const user = pathname.match(/^\/users\/([^/]+)$/);
      if (request.method === "GET" && user) {
        throw new NotFoundError(`User ${user[1]} not found`);
      }
      return notFound(request);
    },
    { log: true, handleUnknownErrors: true },
  ),
};
```

With a router such as itty-router, pass `KitWorkersErrorHandler(opts)` as its `catch` and `KitWorkersNotFoundHandler()` as its `missing` handler.

## Elysia with @wthek/elysia-middleware

Elysia 1 on Bun, or Node.js 18 or later.

```bash
bun add @wthek/elysia-middleware http-error-kit
```

```typescript
import { Elysia } from "elysia";
import { KitElysiaMiddleware } from "@wthek/elysia-middleware";
import { NotFoundError } from "http-error-kit";

const app = new Elysia();

// Before the routes; unknown routes are answered too
KitElysiaMiddleware(app, { log: true, handleUnknownErrors: true });

app.get("/users/:id", ({ params }) => {
  throw new NotFoundError(`User ${params.id} not found`);
});

app.listen(3000);
```

- With `handleUnknownErrors`, Elysia's own errors keep their status in the kit's format: unknown route 404, parse error 400, and schema validation (`t.Object(...)`) 422 with the issues in `details.issues`. The rejected value and the schema are never sent.
- Without it, `.onError(KitElysiaNotFoundHandler())` before `.onError(KitElysiaErrorHandler())` answers unknown routes in the kit's format.

## Oak with @wthek/oak-middleware

Oak 17 (`@oak/oak` from JSR) on Deno, or Node.js 18 or later.

```bash
deno add jsr:@oak/oak npm:@wthek/oak-middleware npm:http-error-kit
# Node.js
npx jsr add @oak/oak && npm install @wthek/oak-middleware http-error-kit
```

With npm 12 or later, add `allow-remote=root` to the project's `.npmrc` before `npx jsr add`: JSR serves its packages from `npm.jsr.io`, and npm 12 refuses tarballs from another host by default (`EALLOWREMOTE`).

```typescript
import { Application, Router } from "@oak/oak";
import { KitOakMiddleware, KitOakNotFoundHandler } from "@wthek/oak-middleware";
import { NotFoundError } from "http-error-kit";

const app = new Application();

// At the top of the stack: every error, then unknown routes
app.use(KitOakMiddleware({ log: true, handleUnknownErrors: true }));
app.use(KitOakNotFoundHandler());

const router = new Router();
router.get("/users/:id", (ctx) => {
  throw new NotFoundError(`User ${ctx.params.id} not found`);
});

app.use(router.routes());
app.use(router.allowedMethods());

await app.listen({ port: 8000 });
```

On Deno, import the npm packages with the `npm:` prefix unless they are in `deno.json`. With `handleUnknownErrors`, Oak's client errors (`ctx.throw(400)`, `ctx.assert`, a bad JSON body) keep their status and message. `router.allowedMethods()` answers are left alone.

## Options

Every adapter on this page takes `{ log, handleUnknownErrors }`, as in SKILL.md section 3B. `log: true` uses `console.error`.
