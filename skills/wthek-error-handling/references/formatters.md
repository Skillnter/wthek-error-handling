# Response formats, formatters and Problem Details

The body of an error response is the error's JSON (`err.toJSON()`). The adapters send it as it is; their options only control logging and unknown errors. Change the body with a formatter.

## Default format

Without a formatter: `{ statusCode, message, details }`, sent as `application/json`. `details` is left out when there are none.

## RFC 9457 Problem Details

One call at startup, before the server handles requests:

```typescript
import { KitHttpErrorConfig, NotFoundError } from "http-error-kit";

KitHttpErrorConfig.useProblemDetails();

// detail: the message; userId: an extension member; the third argument: instance
const err = new NotFoundError(
  "User 42 not found",
  { userId: "42" },
  "/users/42",
);
console.log(err.toJSON());
```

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

- `type` links to the RFC section that defines the status (`getStatusReferenceUrl(status)` from `http-response-status-code`); unregistered codes link to the IANA registry.
- `title` is the status phrase, the same for every occurrence (RFC 9457).
- `detail` is the message. A string `details` is added to it: `new BadRequestError("Invalid input", "email must be valid")` gives `"Invalid input: email must be valid"`. Without a message of your own, there is no `detail`.
- An object `details` becomes extension members; keys that would replace `type`, `title`, `status`, `detail` or `instance` are left out.
- Validation issues (a `details.issues` array, as the transformers send it, or an array `details`) become `invalidParams`.
- Every adapter, `toResponse()` and `serializeKitError()` send it as `application/problem+json`.

`KitHttpErrorConfig.configureFormatter(problemDetailsFormatter)` is the same as `useProblemDetails()`. To keep the 1.x shape (message as `title`, object `details` under `invalidParams`) for existing clients, use `useProblemDetails({ legacyProblemDetails: true })`.

## A custom format

The formatter receives `(statusCode, message, details, ...args)`, where `args` are the arguments after `details`:

```typescript
import { BadRequestError, KitHttpErrorConfig } from "http-error-kit";
import { getStatusName } from "http-response-status-code";

KitHttpErrorConfig.configureFormatter(
  (statusCode, message, details, ...args) => ({
    error: {
      code: getStatusName(statusCode) ?? "UNKNOWN",
      message,
      details,
      requestId: typeof args[0] === "string" ? args[0] : undefined,
    },
  }),
);

throw new BadRequestError("Invalid email", { field: "email" }, "req-123");
```

- Configure it once, at startup. An error takes its format when it is created: errors created before the call keep the default format.
- Whatever the formatter returns, the error keeps `statusCode`, `message` and `name` for handlers and logs, and keys in the output can't replace them or the error's methods.
- A custom format is sent as `application/json`.
- `KitHttpErrorConfig.resetFormatter()` restores the default format, for example between tests.

## One error with its own format

`setFormatter()` changes the format of one error, whatever the global setting:

```typescript
import { PaymentRequiredError } from "http-error-kit";

throw new PaymentRequiredError("Card declined", {
  code: "CARD_DECLINED",
}).setFormatter((statusCode, message, details) => ({
  status: statusCode,
  error_description: message,
  reason: details,
}));
```

## Which format applies

1. The error's own formatter (`setFormatter()`).
2. The global formatter that was active when the error was created.
3. The default format.

Errors from `http-error-kit/generic` and `KitGeneralError` always use the default format.

## MCP

For MCP tool results, use `toMcpToolResult()` from `@wthek/mcp-error-formatter` instead of a formatter ([mcp.md](./mcp.md)). It works with whatever format is configured for HTTP.
