# Fastify with @wthek/fastify-middleware

Fastify 4 or 5, Node.js 18 or later.

```bash
npm install @wthek/fastify-middleware http-error-kit
```

## Setup

```typescript
import Fastify from "fastify";
import {
  KitFastifyMiddleware,
  KitFastifyNotFoundHandler,
} from "@wthek/fastify-middleware";
import { NotFoundError } from "http-error-kit";

const app = Fastify();

// Before the routes: every error, then unknown routes
KitFastifyMiddleware(app, { log: true, handleUnknownErrors: true });
app.setNotFoundHandler(KitFastifyNotFoundHandler());

app.get<{ Params: { id: string } }>("/users/:id", async (request) => {
  throw new NotFoundError(`User ${request.params.id} not found`);
});

app.listen({ port: 3000 });
```

## One plugin only

`KitFastifyErrorHandler(opts)` returns the handler, for `setErrorHandler()` inside a plugin. Routes outside the plugin keep their own error handler.

```typescript
import Fastify from "fastify";
import { KitFastifyErrorHandler } from "@wthek/fastify-middleware";
import { ForbiddenError } from "http-error-kit";

const app = Fastify();

app.register(
  async (admin) => {
    admin.setErrorHandler(
      KitFastifyErrorHandler({ handleUnknownErrors: true }),
    );
    admin.get("/stats", async () => {
      throw new ForbiddenError("Admins only");
    });
  },
  { prefix: "/admin" },
);
```

## Options

| Option                | Type                                                         | Default | Effect                                                                                   |
| --------------------- | ------------------------------------------------------------ | ------- | ---------------------------------------------------------------------------------------- |
| `handleUnknownErrors` | `boolean`                                                    | `false` | Unknown errors get a 500 in the kit's format; Fastify's own 4xx errors keep their status |
| `log`                 | `boolean \| ((error: unknown, req: FastifyRequest) => void)` | `false` | `true` logs with `request.log.error`; a function receives the original error             |

## What the handler does

- Kit errors: their status, headers and body (your format or Problem Details), whatever the route's response schema says.
- Fastify's own 4xx errors with `handleUnknownErrors`: schema validation, invalid JSON, body too large, unsupported media type. Schema validation errors list their issues in `details.issues` (or `invalidParams`), each with `path` (such as `body/age`), `message` and `keyword`.
- Other errors with `handleUnknownErrors`: a 500 "Internal Server Error".
- Without `handleUnknownErrors`, errors that aren't kit errors go to the next error handler; a 5xx arrives as `Error("Internal Server Error")` with the original as its `cause`.

Validating in the handler with Zod, Valibot or TypeBox works as in [zod.md](./zod.md): throw from a parse helper and the handler sends the 400.
