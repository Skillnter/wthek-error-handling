---
name: wthek-error-handling
description: >-
  Use when adding, reviewing, refactoring or upgrading HTTP error handling in a
  JavaScript or TypeScript backend: error middleware, 404 handling, RFC 9457
  Problem Details, HTTP status codes, validation errors from Zod, Valibot or
  TypeBox, or MCP tool errors. Covers Express, Fastify, Hono, Koa, NestJS,
  Restify, Next.js, Cloudflare Workers, Elysia, Oak, GraphQL (Apollo, Yoga),
  tRPC, Connect RPC and MCP servers, with the @wthek 2.x packages,
  http-error-kit 2.x and http-response-status-code 2.x.
---

# WTHek error handling (2.x)

Code throws named errors from [`http-error-kit`](https://www.npmjs.com/package/http-error-kit) (`NotFoundError`, `BadRequestError`, ...). One `@wthek` adapter per framework turns anything thrown into the HTTP response:

- **Kit errors** keep their status, headers and body.
- **The framework's own 4xx errors** (bad JSON, body too large, unknown route) keep their status.
- **Everything else** becomes a 500 whose message is only "Internal Server Error". The original error is logged, never sent.

Status codes come from [`http-response-status-code`](https://www.npmjs.com/package/http-response-status-code) constants instead of numbers.

This skill covers the 2.x line. Every `@wthek` package, `http-error-kit` and `http-response-status-code` are 2.x together; never mix them with 1.x.

## 1. Workflow

1. **Read `package.json`.** Find the framework, the validation library and any installed `@wthek/*`, `http-error-kit` or `http-response-status-code` versions.
2. **Upgrade 1.x first.** If any of them is 1.x, upgrade all of them to 2.x together, then fix the code: [references/upgrading.md](./references/upgrading.md).
3. **Install the adapter and the kit.** `http-error-kit` is a peer dependency in 2.x, so install it next to the adapter, with the transformer and the validation library if the project validates input:

   ```bash
   npm install @wthek/fastify-middleware http-error-kit @wthek/zod-transformer zod
   ```

   Add `http-response-status-code` when the code imports status constants; the adapters no longer install it.

4. **Wire the adapter** as the framework's reference shows (section 2): the error handler, the not-found handler, and `handleUnknownErrors: true`.
5. **Replace hand-written error responses** with thrown named errors (section 3A).
6. **Verify** with the checklist in section 8.

## 2. Package matrix

| Framework               | Package                          | Register the error handler                                           | Unknown routes                                             | Reference                                         |
| ----------------------- | -------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------- |
| Express 4, 5            | `@wthek/express-middleware`      | `app.use(KitExpressMiddleware(opts))` after all routes               | `app.use(KitExpressNotFoundHandler())` before it           | [express.md](./references/express.md)             |
| Fastify 4, 5            | `@wthek/fastify-middleware`      | `KitFastifyMiddleware(app, opts)` before the routes                  | `app.setNotFoundHandler(KitFastifyNotFoundHandler())`      | [fastify.md](./references/fastify.md)             |
| Hono 4                  | `@wthek/hono-middleware`         | `KitHonoMiddleware(app, opts)` before the routes                     | `app.notFound(KitHonoNotFoundHandler())`                   | [hono.md](./references/hono.md)                   |
| Koa 2, 3                | `@wthek/koa-middleware`          | `KitKoaMiddleware(app, opts)` at the top of the stack                | `app.use(KitKoaNotFoundHandler())` right after it          | [koa.md](./references/koa.md)                     |
| NestJS 8 to 11          | `@wthek/nestjs-middleware`       | `KitNestJsMiddleware(app, opts)` in `bootstrap()`                    | Answered by the same filter                                | [nestjs.md](./references/nestjs.md)               |
| Restify 10 to 12        | `@wthek/restify-middleware`      | `server.on("restifyError", KitRestifyMiddleware(opts))`              | `server.on("NotFound", KitRestifyNotFoundHandler())`       | [restify.md](./references/restify.md)             |
| Next.js 13.2 to 16      | `@wthek/next-error-handler`      | Wrap each route handler in `KitNextRouteHandler(handler, opts)`      | `KitNextNotFoundHandler()` in `app/api/[...path]/route.ts` | [edge-runtimes.md](./references/edge-runtimes.md) |
| Cloudflare Workers      | `@wthek/workers-middleware`      | `fetch: KitWorkersMiddleware(handler, opts)`                         | Return `KitWorkersNotFoundHandler()(request)`              | [edge-runtimes.md](./references/edge-runtimes.md) |
| Elysia 1 (Bun)          | `@wthek/elysia-middleware`       | `KitElysiaMiddleware(app, opts)` before the routes                   | Answered by the same handler                               | [edge-runtimes.md](./references/edge-runtimes.md) |
| Oak 17 (Deno, Node.js)  | `@wthek/oak-middleware`          | `app.use(KitOakMiddleware(opts))` at the top of the stack            | `app.use(KitOakNotFoundHandler())` right after it          | [edge-runtimes.md](./references/edge-runtimes.md) |
| GraphQL (Apollo, Yoga)  | `@wthek/graphql-error-formatter` | Apollo `formatError`; Yoga `maskedErrors.maskError`                  | n/a                                                        | [protocols.md](./references/protocols.md)         |
| tRPC 10, 11             | `@wthek/trpc-transformer`        | `initTRPC.create({ errorFormatter: createKitErrorFormatter(opts) })` | n/a                                                        | [protocols.md](./references/protocols.md)         |
| Connect RPC 2           | `@wthek/connect-interceptor`     | `interceptors: [KitConnectInterceptor(opts)]`                        | n/a                                                        | [protocols.md](./references/protocols.md)         |
| MCP servers and clients | `@wthek/mcp-error-formatter`     | `return toMcpToolResult(err)` in each tool's `catch`                 | n/a                                                        | [mcp.md](./references/mcp.md)                     |

Validation libraries:

| Library                                                   | Package                                                                    | Reference                             |
| --------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------- |
| Zod 3.22+, 4, Zod Mini                                    | `@wthek/zod-transformer`; on Express also `@wthek/zod-express-interceptor` | [zod.md](./references/zod.md)         |
| Valibot 1                                                 | `@wthek/valibot-transformer`                                               | [valibot.md](./references/valibot.md) |
| TypeBox 1 (`typebox`), 0.32 to 0.34 (`@sinclair/typebox`) | `@wthek/typebox-transformer`                                               | [typebox.md](./references/typebox.md) |

Every package needs Node.js 18 or later (Bun, Deno and Workers for the adapters made for them). Complete, runnable apps are in [examples/](./examples/).

## 3. Rules

### A. Throw named errors

Throw a class from `http-error-kit` wherever the problem is found: in a route, a service or a repository. Don't build error responses by hand.

```typescript
import express from "express";
import { ConflictError, NotFoundError } from "http-error-kit";
import { CREATED } from "http-response-status-code";

declare function findUser(id: string): Promise<{ id: string } | undefined>;
declare function emailTaken(email: string): Promise<boolean>;

const app = express();
app.use(express.json());

app.get("/users/:id", async (req, res) => {
  const user = await findUser(req.params.id);
  // Avoid: res.status(404).json({ error: "not found" })
  if (!user) throw new NotFoundError(`User ${req.params.id} not found`);
  res.json(user);
});

app.post("/users", async (req, res) => {
  // The second argument is machine-readable detail for the client
  if (await emailTaken(req.body.email)) {
    throw new ConflictError("Email already registered", { field: "email" });
  }
  res.status(CREATED).json(req.body);
});
```

- Never `throw new Error()` for a client error: it becomes a 500. Never throw a string or an object literal.
- Every class takes `(message?, details?, ...args)`. Without a message, the status phrase is the message.
- Use the 2.x names for 413, 414, 416 and 422: `ContentTooLargeError`, `UriTooLongError`, `RangeNotSatisfiableError`, `UnprocessableContentError`. The 1.x names still work but are deprecated.
- For a status without a class, use `new KitHttpError(statusCode, message, details)` with a constant from `http-response-status-code`.
- Adapters treat an error as a client error only when its origin is certain: a kit error, or one the framework marks itself (Express's body parser, Koa's `ctx.throw(400)`, Nest's `HttpException`). Everything else is a masked 500. On Hono, Next.js and Workers, `await req.json()` throws a plain `SyntaxError` for a malformed body, which can't be told apart from a server bug, so the code that reads the body throws the `BadRequestError` ([hono.md](./references/hono.md), [edge-runtimes.md](./references/edge-runtimes.md)).

### B. Turn on `handleUnknownErrors`

Every adapter takes `{ log, handleUnknownErrors }`, and `handleUnknownErrors` is off by default. Turn it on: unknown errors are then answered with a 500 in the same format as every other error, the framework's own 4xx errors keep their status, and nothing about an unknown error is sent. Set `log: true` (or a function) so the original error reaches your logs.

### C. Register in the right place

- **Express**: the error middleware is the last `app.use()`, after the routes. The Zod interceptor and the not-found handler go between the routes and it.
- **Koa, Oak**: the error middleware is the first `app.use()`, because it wraps everything after it. The not-found handler comes right after it.
- **Fastify, Hono, Elysia**: call `KitFastifyMiddleware(app)`, `KitHonoMiddleware(app)` or `KitElysiaMiddleware(app)` before defining routes.
- **Next.js**: there is no global error middleware. Wrap every route handler export and every server action.

### D. Answer unknown routes in the same format

Register the adapter's not-found handler (section 2), so a wrong URL gets a JSON (or Problem Details) 404 instead of the framework's HTML page.

### E. Configure the response format once, at startup

`KitHttpErrorConfig.useProblemDetails()` or `KitHttpErrorConfig.configureFormatter(fn)` runs once, before the server starts. An error takes its format when it is created, so errors created before the call keep the default format. See [formatters.md](./references/formatters.md).

### F. Writing your own error handler

When no adapter fits, call `serializeKitError(err, { handleUnknownErrors: true })`. It returns `{ status, headers, contentType, body }` for anything thrown, never throws, and returns only headers that are safe to send. Check that the response hasn't started first.

```typescript
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { serializeKitError } from "http-error-kit";

const app = express();

app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  // Once the response has started, only Express can end it
  if (res.headersSent) return next(err);
  console.error(err);
  const out = serializeKitError(err, { handleUnknownErrors: true });
  res
    .status(out.status)
    .set(out.headers)
    .type(out.contentType)
    .send(JSON.stringify(out.body));
});
```

For the Fetch API (Workers, Bun, Deno, Next.js), a kit error converts itself: `return err.toResponse()`. Check it is one with `isKitError(err)` first; `instanceof` misses errors from a second copy or the other module build of the kit.

### G. Code style

- `catch (err: unknown)`, never `catch (err: any)`.
- No `try { ... } catch (err) { throw err; }`, and no empty `catch {}`: catch only to convert, add context or clean up.
- Don't send `err.stack`, `err.message` of unknown errors, or database errors to the client.
- Use status constants for success codes too: `res.status(CREATED)`, not `res.status(201)`.
- Read optional status values with `??`, not `||`.
- Attach response headers to the error: `new UnauthorizedError("Token expired").setHeader("WWW-Authenticate", "Bearer")`, `new TooManyRequestsError().setHeader("Retry-After", "60")`. Every adapter sends them.

## 4. http-error-kit essentials

| Export                                                                        | Use                                                                                       |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 42 named classes (`BadRequestError` ... `NetworkAuthenticationRequiredError`) | `new NotFoundError(message?, details?, ...args)`                                          |
| `KitHttpError`                                                                | `new KitHttpError(statusCode, message, details?, ...args)`; follows the configured format |
| `KitGeneralError`                                                             | Same arguments; always the default `{ statusCode, message, details }` format              |
| `isKitError`, `isKitHttpError`, `isKitGeneralError`                           | Type guards that work across module builds and package copies                             |
| `serializeKitError(err, { handleUnknownErrors: true })`                       | `{ status, headers, contentType, body }` for a custom error handler                       |
| `err.toResponse(init?)`                                                       | A Fetch API `Response` (Node.js 18+, Workers, Bun, Deno)                                  |
| `err.setHeader(name, value)`, `err.setHeaders(map)`                           | Response headers; chainable                                                               |
| `err.setFormatter(fn)`                                                        | A format for this error only                                                              |
| `KitHttpErrorConfig`                                                          | `useProblemDetails()`, `configureFormatter(fn)`, `resetFormatter()`                       |

Every error has `statusCode`, `message` and `name` (its class name, so logs read `NotFoundError: User 42 not found`), whatever the format. Entry points: `http-error-kit` (use this), `http-error-kit/http` (always `KitHttpError`), `http-error-kit/generic` (always `KitGeneralError`).

## 5. Response formats

Default format, `new NotFoundError("User 42 not found", { userId: "42" })`, sent as `application/json`:

```json
{
  "statusCode": 404,
  "message": "User 42 not found",
  "details": { "userId": "42" }
}
```

An unknown error with `handleUnknownErrors: true`:

```json
{ "statusCode": 500, "message": "Internal Server Error" }
```

RFC 9457 Problem Details after `KitHttpErrorConfig.useProblemDetails()`, sent as `application/problem+json`. `title` is the status phrase, the message is `detail`, an object `details` becomes extension members, and a third string argument becomes `instance`:

```json
{
  "type": "https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.5",
  "title": "Not Found",
  "status": 404,
  "detail": "User 42 not found",
  "userId": "42",
  "instance": "/users/42"
}
```

Validation errors from the transformers, default format and Problem Details (where the issues become `invalidParams`):

```json
{
  "statusCode": 400,
  "message": "Zod Validation Failed",
  "details": {
    "issues": [
      {
        "code": "too_small",
        "path": ["age"],
        "message": "Too small: expected number to be >=18",
        "origin": "number",
        "minimum": 18,
        "inclusive": true
      }
    ]
  }
}
```

```json
{
  "type": "https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.1",
  "title": "Bad Request",
  "status": 400,
  "detail": "Zod Validation Failed",
  "invalidParams": [
    {
      "code": "too_small",
      "path": ["age"],
      "message": "Too small: expected number to be >=18",
      "origin": "number",
      "minimum": 18,
      "inclusive": true
    }
  ]
}
```

## 6. Validation

Each transformer has a throwing and a non-throwing function:

| Package                      | Throws (`never`)                    | Returns `KitHttpError` or `null` | Default message               |
| ---------------------------- | ----------------------------------- | -------------------------------- | ----------------------------- |
| `@wthek/zod-transformer`     | `KitZodTransformer(err, opts?)`     | `fromZodError(err, opts?)`       | `"Zod Validation Failed"`     |
| `@wthek/valibot-transformer` | `KitValibotTransformer(err, opts?)` | `fromValiError(err, opts?)`      | `"Valibot Validation Failed"` |
| `@wthek/typebox-transformer` | `KitTypeBoxTransformer(err, opts?)` | `fromTypeBoxError(err, opts?)`   | `"TypeBox Validation Failed"` |

- The status is 400. Pass `{ statusCode: UNPROCESSABLE_CONTENT, message: "..." }` to change it or the message.
- The throwing form rethrows anything that is not a validation error unchanged, so `catch (err) { KitZodTransformer(err); }` is safe.
- Issues never echo the request: the rejected value, received keys and nested union issues are left out. Use the original error for logs.
- On Express with Zod, `@wthek/zod-express-interceptor` converts `ZodError`s anywhere in the app, so routes call `schema.parse()` directly.

```typescript
import { z } from "zod";
import { KitZodTransformer } from "@wthek/zod-transformer";

const CreateUser = z.object({
  name: z.string().min(1),
  age: z.number().int().min(18),
});

// Invalid input becomes a 400 with the issues, sent by the error handler
export function parseCreateUser(data: unknown) {
  try {
    return CreateUser.parse(data);
  } catch (err) {
    KitZodTransformer(err);
  }
}
```

## 7. Status codes

Import constants by name: `import { CREATED, NOT_FOUND } from "http-response-status-code"`. 2.x uses the RFC 9110 names (`CONTENT_TOO_LARGE`, `URI_TOO_LONG`, `RANGE_NOT_SATISFIABLE`, `UNPROCESSABLE_CONTENT`, `FOUND`); the 1.x names still work but are deprecated.

Lookups don't throw in 2.x: `getStatusName(999)` and `getStatusDescription(999)` return `undefined`, and `isClientError(999)` returns `false`. Full table and helpers: [status-codes.md](./references/status-codes.md).

## 8. Verification checklist

1. The error handler and the not-found handler are registered where section 3C says, with `handleUnknownErrors: true`.
2. A request to a missing resource returns the kit's 404 body, with `application/json` (or `application/problem+json` with Problem Details).
3. Invalid input returns 400 with `details.issues` (or `invalidParams`).
4. A request to an unknown route returns the same 404 format, not HTML.
5. A route that throws `new Error("secret")` returns 500 "Internal Server Error", and "secret" appears only in the logs.
6. Headers set on errors (`WWW-Authenticate`, `Retry-After`) arrive at the client.
7. No hand-written `res.status(4xx/5xx)` responses, magic numbers, `catch (err: any)`, empty catches or catch-and-rethrow remain.
8. Installed `@wthek/*`, `http-error-kit` and `http-response-status-code` are all 2.x.

With the `@wthek/mcp` server connected, its `audit_error_handling` tool checks a file for these problems, and `get_framework_recipe` returns a tested setup ([mcp.md](./references/mcp.md)).

## 9. References

- Frameworks: [Express](./references/express.md), [Fastify](./references/fastify.md), [Hono](./references/hono.md), [Koa](./references/koa.md), [NestJS](./references/nestjs.md), [Restify](./references/restify.md), [Next.js, Workers, Elysia and Oak](./references/edge-runtimes.md)
- Protocols: [GraphQL, tRPC and Connect RPC](./references/protocols.md), [MCP](./references/mcp.md)
- Validation: [Zod](./references/zod.md), [Valibot](./references/valibot.md), [TypeBox](./references/typebox.md)
- Formats and codes: [Formatters and Problem Details](./references/formatters.md), [Status codes](./references/status-codes.md)
- [Upgrading from 1.x](./references/upgrading.md)
