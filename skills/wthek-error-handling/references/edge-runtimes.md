# Edge, Serverless, Bun & Deno Runtimes Reference

Production integration guides for `@wthek/next-error-handler`, `@wthek/workers-middleware`, `@wthek/elysia-middleware`, and `@wthek/oak-middleware`.

---

## 1. Next.js App Router & Server Actions (`@wthek/next-error-handler`)

Next.js App Router has no global Express-style error middleware. Wrap each Route Handler export in `app/api/**/route.ts` with `KitNextRouteHandler`, and wrap `"use server"` actions with `KitNextServerAction`.

### Route Handlers (`app/api/users/route.ts`)

```typescript
import { KitNextRouteHandler } from "@wthek/next-error-handler";
import { KitZodTransformer } from "@wthek/zod-transformer";
import { KitHttpError } from "http-error-kit";
import { CREATED, UNPROCESSABLE_ENTITY } from "http-response-status-code";
import { z } from "zod";

const CreateUserSchema = z.object({ email: z.string().email() });

export const POST = KitNextRouteHandler(
  async (req: Request) => {
    const body = await req.json();
    try {
      const data = CreateUserSchema.parse(body);
      return Response.json({ ok: true, data }, { status: CREATED });
    } catch (error) {
      KitZodTransformer(error, { statusCode: UNPROCESSABLE_ENTITY });
    }
  },
  { log: true, handleUnknownErrors: true },
);
```

### Server Actions (`app/actions/user.ts`)

Next.js strips custom `Error` subclasses across the Server Action RSC boundary in production. `KitNextServerAction` returns a typed, serializable union `{ ok: true, data } | { ok: false, statusCode, error }`:

```typescript
"use server";
import { KitNextServerAction } from "@wthek/next-error-handler";
import { UnauthorizedError } from "http-error-kit";

export const updateProfile = KitNextServerAction(async (userId?: string) => {
  if (!userId) {
    throw new UnauthorizedError("Authentication required");
  }
  return { updated: true };
});

// Client component usage:
// const res = await updateProfile(session?.userId);
// if (!res.ok) { showToast(res.error.message, res.statusCode); }
```

---

## 2. Cloudflare Workers & Pages (`@wthek/workers-middleware`)

Wrap the Worker's `fetch(request, env, ctx)` entrypoint. Zero Node.js built-ins are used, making it V8-isolate safe.

```typescript
import { KitWorkersMiddleware } from "@wthek/workers-middleware";
import { KitHttpError } from "http-error-kit";
import { NOT_FOUND } from "http-response-status-code";

export default {
  fetch: KitWorkersMiddleware(
    async (request: Request, env: Env) => {
      const url = new URL(request.url);
      if (url.pathname === "/health") {
        return Response.json({ ok: true });
      }
      throw new KitHttpError(NOT_FOUND, `Route ${url.pathname} not found`);
    },
    { log: true, handleUnknownErrors: true },
  ),
};
```

For routers like `itty-router`, pass `KitWorkersErrorHandler({ handleUnknownErrors: true })` to the router's `.catch(onError)` handler.

---

## 3. Bun & Elysia.js (`@wthek/elysia-middleware`)

**Ordering rule:** Register `KitElysiaMiddleware(app, ...)` **before** defining routes so Elysia attaches the `.onError()` hook to all subsequent routes.

```typescript
import { Elysia } from "elysia";
import { KitElysiaMiddleware } from "@wthek/elysia-middleware";
import { KitHttpError } from "http-error-kit";
import { NOT_FOUND } from "http-response-status-code";

const app = new Elysia();

// 1. Register global error handler BEFORE routes
KitElysiaMiddleware(app, { log: true, handleUnknownErrors: true });

// 2. Define routes
app.get("/items/:id", ({ params }) => {
  throw new KitHttpError(NOT_FOUND, "Item not found", { id: params.id });
});

app.listen(3000);
```

---

## 4. Deno & Oak (`@wthek/oak-middleware`)

**Ordering rule:** Oak uses an onion middleware stack (like Koa). Register `app.use(KitOakMiddleware(...))` at the **top** of the stack, **before** `router.routes()`.

```typescript
import { Application, Router } from "jsr:@oak/oak";
import { KitHttpError } from "npm:http-error-kit";
import { NOT_FOUND } from "npm:http-response-status-code";
import { KitOakMiddleware } from "npm:@wthek/oak-middleware";

const app = new Application();

// 1. Register error middleware FIRST (top of onion stack)
app.use(KitOakMiddleware({ log: true, handleUnknownErrors: true }));

// 2. Register routes AFTER error middleware
const router = new Router();
router.get("/items/:id", (ctx) => {
  throw new KitHttpError(NOT_FOUND, "Item not found", { id: ctx.params.id });
});

app.use(router.routes());
app.use(router.allowedMethods());
```
