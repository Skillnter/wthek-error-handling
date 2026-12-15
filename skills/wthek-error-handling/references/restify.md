# Restify with @wthek/restify-middleware

Restify 10, 11 or 12, Node.js 18 or later. Restify 10 and 11 themselves run only on Node.js 22 or earlier; Restify 12 needs Node.js 22 or later.

```bash
npm install @wthek/restify-middleware http-error-kit
```

## Setup

Restify reports errors as events, so both handlers are event listeners.

```typescript
import restify from "restify";
import {
  KitRestifyMiddleware,
  KitRestifyNotFoundHandler,
} from "@wthek/restify-middleware";
import { NotFoundError } from "http-error-kit";

const server = restify.createServer();
server.use(restify.plugins.bodyParser());

server.get("/users/:id", async (req) => {
  throw new NotFoundError(`User ${req.params.id} not found`);
});

// Unknown routes, then every error
server.on("NotFound", KitRestifyNotFoundHandler());
server.on(
  "restifyError",
  KitRestifyMiddleware({ log: true, handleUnknownErrors: true }),
);

server.listen(3000);
```

A `NotFoundError` thrown in a route is also reported as `NotFound`; it keeps its own message.

## Options

| Option                | Type                                                  | Default | Effect                                                                                                                                                    |
| --------------------- | ----------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `handleUnknownErrors` | `boolean`                                             | `false` | Unknown errors get a 500 in the kit's format; Restify's own errors (unknown route, method not allowed, invalid JSON, payload too large) keep their status |
| `log`                 | `boolean \| ((error: unknown, req: Request) => void)` | `false` | `true` logs with `console.error`; a function receives the original error                                                                                  |

## What the listener does

- Kit errors: their status, headers and body. Headers Restify sets itself, such as `Allow` on a 405, are kept.
- Other errors without `handleUnknownErrors`: Restify's 500 with the message "Internal Server Error".
