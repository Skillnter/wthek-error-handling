# TypeBox with @wthek/typebox-transformer

TypeBox 1 (the `typebox` package) and `@sinclair/typebox` 0.32 to 0.34.

```bash
npm install @wthek/typebox-transformer http-error-kit typebox
```

## Throwing: `KitTypeBoxTransformer(err, opts?)`

`Value.Assert` throws with every issue. The transformer turns that into a `KitHttpError` and rethrows anything else unchanged.

```typescript
import { Type, type Static } from "typebox";
import { Value } from "typebox/value";
import { KitTypeBoxTransformer } from "@wthek/typebox-transformer";

const CreateUser = Type.Object({
  name: Type.String({ minLength: 1 }),
  age: Type.Integer({ minimum: 18 }),
});

export function parseCreateUser(data: unknown): Static<typeof CreateUser> {
  try {
    Value.Assert(CreateUser, data);
    return data;
  } catch (err) {
    KitTypeBoxTransformer(err);
  }
}
```

On TypeBox 1, `Value.Parse` stops at the first issue; use `Value.Assert` to report them all.

`@sinclair/typebox` before 0.33.4 has no `Value.Assert` or `Value.Parse`. There, check with `Value.Check` and pass `[...Value.Errors(schema, data)]` to `fromTypeBoxError` (below).

## Non-throwing: `fromTypeBoxError(err, opts?)`

Returns the `KitHttpError`, or `null`. Besides a thrown error, it accepts the issues from `Value.Errors()`:

```typescript
import { Type } from "typebox";
import { Value } from "typebox/value";
import { fromTypeBoxError } from "@wthek/typebox-transformer";

const Page = Type.Object({ page: Type.Integer({ minimum: 1 }) });

export function checkPage(input: unknown) {
  const kitError = fromTypeBoxError(Value.Errors(Page, input));
  if (kitError) throw kitError;
}
```

Accepted inputs: errors thrown by `Value.Assert` and `Value.Parse`, the result of `Value.Errors()` (an array or iterator), a single issue, and an object with an `errors` array. TypeBox errors that aren't validation failures (schema or compiler errors) are not converted: `fromTypeBoxError` returns `null` and `KitTypeBoxTransformer` rethrows them.

## Options

| Option       | Default                       | Effect              |
| ------------ | ----------------------------- | ------------------- |
| `statusCode` | `400`                         | The response status |
| `message`    | `"TypeBox Validation Failed"` | The error's message |

## What the client receives

Each issue has `path`, `message` and `type` only; the value and the schema are not sent:

```json
{
  "statusCode": 400,
  "message": "TypeBox Validation Failed",
  "details": {
    "issues": [
      { "path": "/age", "message": "must be >= 18", "type": "minimum" }
    ]
  }
}
```

`sanitizeTypeBoxIssue(issue)` is exported for code that handles TypeBox errors itself.
