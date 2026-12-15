# Express with @wthek/express-middleware

Express 4 or 5, Node.js 18 or later.

```bash
npm install @wthek/express-middleware http-error-kit
```

## Setup

```typescript
import express from "express";
import {
  KitExpressMiddleware,
  KitExpressNotFoundHandler,
} from "@wthek/express-middleware";
import { NotFoundError } from "http-error-kit";

const app = express();
app.use(express.json());

app.get("/users/:id", (req) => {
  throw new NotFoundError(`User ${req.params.id} not found`);
});

// After all routes: unknown routes, then every error
app.use(KitExpressNotFoundHandler());
app.use(KitExpressMiddleware({ log: true, handleUnknownErrors: true }));

app.listen(3000);
```

Order matters: routes, then the Zod interceptor if you use it ([zod.md](./zod.md)), then `KitExpressNotFoundHandler()`, then `KitExpressMiddleware()` last.

## Async routes on Express 4

Express 5 passes errors from async routes to the error middleware. Express 4 does not: catch them and call `next(err)`.

```typescript
import express from "express";
import { NotFoundError } from "http-error-kit";

declare function findUser(id: string): Promise<{ id: string } | undefined>;

const app = express();

app.get("/users/:id", async (req, res, next) => {
  try {
    const user = await findUser(req.params.id);
    if (!user) throw new NotFoundError(`User ${req.params.id} not found`);
    res.json(user);
  } catch (err) {
    next(err);
  }
});
```

## Options

| Option                | Type                                                  | Default | Effect                                                                                                                          |
| --------------------- | ----------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `handleUnknownErrors` | `boolean`                                             | `false` | Errors that aren't kit errors get a 500 "Internal Server Error" in the kit's format; Express's own 4xx errors keep their status |
| `log`                 | `boolean \| ((error: unknown, req: Request) => void)` | `false` | `true` logs with `console.error`; a function receives the original error                                                        |

## What the middleware does

- Kit errors: their status, headers (`setHeader()`) and body. With Problem Details, the content type is `application/problem+json`.
- Express's own 4xx errors (invalid JSON, body too large): their status and message, with `handleUnknownErrors`.
- Other errors: a 500 with only "Internal Server Error" with `handleUnknownErrors`; without it, they go on to Express's default handler.
- If the response has already started, it calls `next(err)` so Express can end it.

## Writing your own error middleware

Use `serializeKitError()` and check `res.headersSent`, as in SKILL.md section 3F.
