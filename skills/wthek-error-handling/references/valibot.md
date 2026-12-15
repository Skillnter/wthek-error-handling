# Valibot with @wthek/valibot-transformer

Valibot 1.

```bash
npm install @wthek/valibot-transformer http-error-kit valibot
```

## Throwing: `KitValibotTransformer(err, opts?)`

Throws a `KitHttpError` for a `ValiError`, and rethrows anything else unchanged.

```typescript
import * as v from "valibot";
import { KitValibotTransformer } from "@wthek/valibot-transformer";

const CreateUser = v.object({
  name: v.pipe(v.string(), v.minLength(1)),
  age: v.pipe(v.number(), v.integer(), v.minValue(18)),
});

export function parseCreateUser(data: unknown) {
  try {
    return v.parse(CreateUser, data);
  } catch (err) {
    KitValibotTransformer(err);
  }
}
```

## Non-throwing: `fromValiError(err, opts?)`

Returns the `KitHttpError`, or `null` for anything that isn't a `ValiError`. With `safeParse`, build the `ValiError` from the issues:

```typescript
import * as v from "valibot";
import { fromValiError } from "@wthek/valibot-transformer";

const Email = v.pipe(v.string(), v.email());

export function parseEmail(input: unknown) {
  const result = v.safeParse(Email, input);
  if (!result.success) {
    throw fromValiError(new v.ValiError(result.issues));
  }
  return result.output;
}
```

## Options

| Option       | Default                       | Effect              |
| ------------ | ----------------------------- | ------------------- |
| `statusCode` | `400`                         | The response status |
| `message`    | `"Valibot Validation Failed"` | The error's message |

## What the client receives

Each issue in `details.issues` (or `invalidParams`) has `kind`, `type`, `expected`, `message` and `path`, where `path` is the keys only (`["users", 0, "email"]`):

```json
{
  "statusCode": 400,
  "message": "Valibot Validation Failed",
  "details": {
    "issues": [
      {
        "kind": "validation",
        "type": "min_value",
        "expected": ">=18",
        "message": "Invalid value: Expected >=18",
        "path": ["age"]
      }
    ]
  }
}
```

Default messages stop before the rejected value; custom messages are sent as written. Nested union issues are dropped. `isValiError(err)` and `sanitizeValibotIssue(issue)` are exported.
