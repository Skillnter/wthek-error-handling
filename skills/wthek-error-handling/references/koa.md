# Koa with @wthek/koa-middleware

Koa 2 or 3, Node.js 18 or later.

```bash
npm install @wthek/koa-middleware http-error-kit
```

## Setup

The error middleware must be first: Koa middleware wraps everything registered after it.

```typescript
import Koa from "koa";
import { KitKoaMiddleware, KitKoaNotFoundHandler } from "@wthek/koa-middleware";
import { NotFoundError } from "http-error-kit";

const app = new Koa();

// At the top of the stack: every error, then unknown routes
KitKoaMiddleware(app, { log: true, handleUnknownErrors: true });
app.use(KitKoaNotFoundHandler());

app.use(async (ctx, next) => {
  const user = ctx.path.match(/^\/users\/([^/]+)$/);
  if (ctx.method === "GET" && user) {
    throw new NotFoundError(`User ${user[1]} not found`);
  }
  await next();
});

app.listen(3000);
```

`KitKoaMiddleware(app, opts)` registers the middleware on `app`. `app.use(KitKoaMiddleware(opts))` does the same; use it to place the middleware yourself, for example on a sub-application. With `@koa/router`, register `router.routes()` after both.

## Options

| Option                | Type                                                  | Default | Effect                                                                                                                                              |
| --------------------- | ----------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `handleUnknownErrors` | `boolean`                                             | `false` | Unknown errors get a 500 in the kit's format; 4xx errors (`ctx.throw(400)`, body parsers) keep their status, and their message when `expose` is set |
| `log`                 | `boolean \| ((error: unknown, ctx: Context) => void)` | `false` | `true` logs with `console.error`; a function receives the original error                                                                            |
| `emitAppError`        | `boolean`                                             | `false` | Also emits Koa's `error` event, for `app.on("error", ...)` listeners such as Sentry                                                                 |

## What the middleware does

- Kit errors: their status, headers and body.
- If the response has already started, the error is rethrown to Koa, which ends the request and emits `error`.
- `throw null` is rethrown as an `Error`, so Koa answers 500 instead of leaving the request open.
