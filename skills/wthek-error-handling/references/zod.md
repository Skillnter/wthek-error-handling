# Zod with @wthek/zod-transformer and @wthek/zod-express-interceptor

Zod 3.22+, Zod 4 and Zod Mini, including the `zod/v3`, `zod/v4` and `zod/mini` subpaths. Errors are recognised by shape, so every Zod build and copy works.

| Package                          | Use                                                                         |
| -------------------------------- | --------------------------------------------------------------------------- |
| `@wthek/zod-express-interceptor` | Express: converts every `ZodError` in the app; routes call `schema.parse()` |
| `@wthek/zod-transformer`         | Every other framework, and anywhere you parse yourself                      |

## Express

```bash
npm install @wthek/zod-express-interceptor @wthek/express-middleware http-error-kit zod
```

```typescript
import express from "express";
import { z } from "zod";
import { KitZodExpressInterceptor } from "@wthek/zod-express-interceptor";
import {
  KitExpressMiddleware,
  KitExpressNotFoundHandler,
} from "@wthek/express-middleware";
import { CREATED } from "http-response-status-code";

const CreateUser = z.object({
  name: z.string().min(1),
  age: z.number().int().min(18),
});

const app = express();
app.use(express.json());

app.post("/users", (req, res) => {
  res.status(CREATED).json(CreateUser.parse(req.body));
});

// After all routes: Zod errors, unknown routes, then every error
app.use(KitZodExpressInterceptor());
app.use(KitExpressNotFoundHandler());
app.use(KitExpressMiddleware({ log: true, handleUnknownErrors: true }));

app.listen(3000);
```

The interceptor must come after the routes and before `KitExpressMiddleware()`. It takes the same options as the transformer.

## Any framework

```bash
npm install @wthek/zod-transformer http-error-kit zod
```

`KitZodTransformer(err, opts?)` throws: a `KitHttpError` for a Zod error, the original error otherwise. Use it in a `catch`:

```typescript
import { z } from "zod";
import { KitZodTransformer } from "@wthek/zod-transformer";

const CreateUser = z.object({
  name: z.string().min(1),
  age: z.number().int().min(18),
});

export function parseCreateUser(data: unknown) {
  try {
    return CreateUser.parse(data);
  } catch (err) {
    KitZodTransformer(err);
  }
}
```

`fromZodError(err, opts?)` returns the `KitHttpError`, or `null` for anything that isn't a Zod error. Use it with `safeParse`:

```typescript
import { z } from "zod";
import { fromZodError } from "@wthek/zod-transformer";
import { UNPROCESSABLE_CONTENT } from "http-response-status-code";

const Query = z.object({ page: z.coerce.number().int().min(1) });

export function parseQuery(query: unknown) {
  const result = Query.safeParse(query);
  if (!result.success) {
    throw fromZodError(result.error, {
      statusCode: UNPROCESSABLE_CONTENT,
      message: "Invalid query",
    });
  }
  return result.data;
}
```

## Options

| Option       | Default                   | Effect              |
| ------------ | ------------------------- | ------------------- |
| `statusCode` | `400`                     | The response status |
| `message`    | `"Zod Validation Failed"` | The error's message |

## What the client receives

The issues are in `details.issues` (or `invalidParams` with Problem Details), with Zod's `code`, `path` and `message` and the limits from the schema (`expected`, `minimum`, `maximum`, `format`, `values`, ...). Left out, because they can contain request data: `input` (Zod 4 `reportInput`), `received`, the `keys` of `unrecognized_keys`, the nested issues of `invalid_union` and the `pattern` of `invalid_format`. BigInt limits are sent as strings. The full issues stay on the `ZodError` for your logs.

`isZodError(err)` and `sanitizeZodIssue(issue)` are exported for code that handles Zod errors itself.
