# Upgrading from 1.x to 2.x

Upgrade every `@wthek/*` package, `http-error-kit` and `http-response-status-code` together. A 2.x adapter needs `http-error-kit` 2.x, and a 1.x adapter doesn't recognise every 2.x error.

## 1. Packages

`http-error-kit` is a peer dependency of every 2.x adapter and transformer, and the adapters no longer install `http-response-status-code`. Install both directly:

```bash
npm install @wthek/express-middleware@^2 http-error-kit@^2 http-response-status-code@^2
```

Check with `npm ls http-error-kit`: only 2.x copies should be listed.

## 2. Code changes

| Find                                                                                                                       | Replace with                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `RequestTooLongError`, `RequestUriTooLongError`, `RequestedRangeNotSatisfiableError`, `UnprocessableEntityError`           | `ContentTooLargeError`, `UriTooLongError`, `RangeNotSatisfiableError`, `UnprocessableContentError` (the old names still work until 3.0) |
| `REQUEST_TOO_LONG`, `REQUEST_URI_TOO_LONG`, `REQUESTED_RANGE_NOT_SATISFIABLE`, `UNPROCESSABLE_ENTITY`, `MOVED_TEMPORARILY` | `CONTENT_TOO_LARGE`, `URI_TOO_LONG`, `RANGE_NOT_SATISFIABLE`, `UNPROCESSABLE_CONTENT`, `FOUND`                                          |
| `try { getStatusName(code) } catch { ... }`                                                                                | `getStatusName(code) ?? fallback`: lookups return `undefined` instead of throwing                                                       |
| `try { isClientError(code) } catch { ... }`                                                                                | `isClientError(code)`: the `is*` checks return `false` instead of throwing                                                              |
| Comparisons with old phrases (`"Payload Too Large"`, `"Unprocessable Entity"`)                                             | The RFC 9110 phrases (`"Content Too Large"`, `"Unprocessable Content"`)                                                                 |
| `KitExceptionFilter` (NestJS)                                                                                              | `KitNestJsExceptionFilter`, or `KitNestJsMiddleware(app, opts)`                                                                         |
| A hand-written tRPC `errorFormatter`                                                                                       | `createKitErrorFormatter({ handleUnknownErrors: true })`                                                                                |
| Error middleware that reads `err.statusCode \|\| 500` and sends `err.toJSON()`                                             | `serializeKitError(err, { handleUnknownErrors: true })` (SKILL.md section 3F)                                                           |
| `KitHttpErrorConfig.useRfcProblemDetails()`                                                                                | `KitHttpErrorConfig.useProblemDetails()` (the old name still works)                                                                     |
| `@sinclair/typebox` 0.32 to 0.34                                                                                           | Still supported; TypeBox 1 (`typebox`) is supported too                                                                                 |

## 3. Behaviour that changed

- **Problem Details:** `title` is the status phrase and the message is `detail`. An object `details` becomes extension members instead of `invalidParams`; validation issues are `invalidParams`. Clients that read `title` for the message need updating, or keep the 1.x shape with `useProblemDetails({ legacyProblemDetails: true })`.
- **Problem Details content type:** every adapter sends `application/problem+json`.
- **Messages and names:** errors carry their message (1.x left it `""` for errors from `http-error-kit`) and their class name as `name`.
- **Headers** set with `setHeader()` are sent by every adapter.
- **Framework 4xx errors** (bad JSON, body too large, Nest `HttpException`, Hono `HTTPException`) keep their status with `handleUnknownErrors` instead of becoming 500.
- **Not-found handlers** are new: add the adapter's handler (SKILL.md section 2).
- **Validation issues** no longer echo the request (Zod `input` and `received`, Valibot path values, TypeBox values and schemas). Clients that read those fields lose them.
- **GraphQL:** `maskUnknownErrors` is on by default; `extensions.http` is only added with `http: true`.
- **MCP:** unknown errors are masked in tool results; 400 maps to `-32602` and 503 to the `UNAVAILABLE` category.
- **NestJS:** registered as an exception filter, so kit errors thrown in controllers keep their status (1.x answered 500).

## 4. Check

Run the checklist in SKILL.md section 8. Search the code for the old class and constant names; they still compile, so the compiler won't point them out.
