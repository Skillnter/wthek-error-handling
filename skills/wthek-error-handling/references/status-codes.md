# http-response-status-code 2.x

Named constants and helpers for HTTP status codes. No dependencies; named imports are tree-shaken.

```bash
npm install http-response-status-code
```

## Constants

```typescript
import { CREATED, NO_CONTENT, NOT_FOUND } from "http-response-status-code";
import * as STATUS from "http-response-status-code";

console.log(CREATED, NO_CONTENT, NOT_FOUND, STATUS.OK); // 201 204 404 200
```

CommonJS: `const { NOT_FOUND } = require("http-response-status-code")`. `CODES.HTTP_CODE_404` is the same value through an enum.

Use constants for every status the code sets, success codes included:

```typescript
import express from "express";
import { CREATED, NO_CONTENT } from "http-response-status-code";

const app = express();

app.post("/users", (req, res) => {
  res.status(CREATED).json({ id: "42" });
});

app.delete("/users/:id", (req, res) => {
  res.status(NO_CONTENT).end();
});
```

For errors, throw a class from `http-error-kit` instead; it carries its status.

## Helpers

| Function                                                                                                                    | Returns                                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `getStatusCode(name)`                                                                                                       | `getStatusCode("NOT_FOUND")` is `404`; `undefined` for an unknown name                                    |
| `getStatusName(code)`                                                                                                       | `getStatusName(404)` is `"NOT_FOUND"`; `undefined` for an unknown code                                    |
| `getStatusDescription(code)`                                                                                                | `getStatusDescription(413)` is `"Content Too Large"`; `undefined` for an unknown code                     |
| `getStatusClass(code)`                                                                                                      | `"Informational"`, `"Success"`, `"Redirectional"`, `"ClientError"`, `"ServerError"`, or `undefined`       |
| `getStatusReferenceUrl(code)`                                                                                               | The RFC section that defines the code (the IANA registry for unregistered codes)                          |
| `isInformational`, `isSuccess`, `isRedirectional`, `isClientError`, `isServerError`                                         | `true` when the code is in that range (`isSuccess(299)` is `true`), otherwise `false`                     |
| `isError(code)`                                                                                                             | `true` for 4xx and 5xx                                                                                    |
| `isValidStatusCode(code)`                                                                                                   | `true` for every code in the package, including the unofficial 122, 419 and 420                           |
| `isRegisteredStatusCode(code)`                                                                                              | `true` only for codes in the IANA registry                                                                |
| `toResponseInit(code, init?)`                                                                                               | `{ status, statusText, ...init }` for `new Response()`; throws for unknown codes and `RangeError` for 1xx |
| `getInformationalCodes()`, `getSuccessCodes()`, `getRedirectionalCodes()`, `getClientErrorCodes()`, `getServerErrorCodes()` | The codes of each class                                                                                   |

None of the lookups throw in 2.x; only `toResponseInit` does. Read a name with a fallback:

```typescript
import { getStatusName } from "http-response-status-code";

export const statusLabel = (code: number) => getStatusName(code) ?? "UNKNOWN";
```

Codes can also be passed as exact three-digit strings (`isError("404")`), for untyped input.

## Fetch API responses

```typescript
import { CREATED, toResponseInit } from "http-response-status-code";

export function created(body: unknown) {
  return new Response(JSON.stringify(body), {
    ...toResponseInit(CREATED),
    headers: { "Content-Type": "application/json" },
  });
}
```

## All codes

2.x names follow RFC 9110. The 1.x names still work, with the same values, but are deprecated: `MOVED_TEMPORARILY` (use `FOUND`), `REQUEST_TOO_LONG` (`CONTENT_TOO_LARGE`), `REQUEST_URI_TOO_LONG` (`URI_TOO_LONG`), `REQUESTED_RANGE_NOT_SATISFIABLE` (`RANGE_NOT_SATISFIABLE`), `UNPROCESSABLE_ENTITY` (`UNPROCESSABLE_CONTENT`).

| Code | Constant                          | Phrase                                      |
| ---- | --------------------------------- | ------------------------------------------- |
| 100  | `CONTINUE`                        | Continue                                    |
| 101  | `SWITCHING_PROTOCOLS`             | Switching Protocols                         |
| 102  | `PROCESSING`                      | Processing                                  |
| 103  | `EARLY_HINTS`                     | Early Hints                                 |
| 122  | `TOO_LONG`                        | Too Long (unofficial)                       |
| 200  | `OK`                              | OK                                          |
| 201  | `CREATED`                         | Created                                     |
| 202  | `ACCEPTED`                        | Accepted                                    |
| 203  | `NON_AUTHORITATIVE_INFORMATION`   | Non-Authoritative Information               |
| 204  | `NO_CONTENT`                      | No Content                                  |
| 205  | `RESET_CONTENT`                   | Reset Content                               |
| 206  | `PARTIAL_CONTENT`                 | Partial Content                             |
| 207  | `MULTI_STATUS`                    | Multi-Status                                |
| 208  | `ALREADY_REPORTED`                | Already Reported                            |
| 226  | `IM_USED`                         | IM Used                                     |
| 300  | `MULTIPLE_CHOICES`                | Multiple Choices                            |
| 301  | `MOVED_PERMANENTLY`               | Moved Permanently                           |
| 302  | `FOUND`                           | Found                                       |
| 303  | `SEE_OTHER`                       | See Other                                   |
| 304  | `NOT_MODIFIED`                    | Not Modified                                |
| 305  | `USE_PROXY`                       | Use Proxy                                   |
| 306  | `SWITCH_PROXY`                    | Switch Proxy                                |
| 307  | `TEMPORARY_REDIRECT`              | Temporary Redirect                          |
| 308  | `PERMANENT_REDIRECT`              | Permanent Redirect                          |
| 400  | `BAD_REQUEST`                     | Bad Request                                 |
| 401  | `UNAUTHORIZED`                    | Unauthorized                                |
| 402  | `PAYMENT_REQUIRED`                | Payment Required                            |
| 403  | `FORBIDDEN`                       | Forbidden                                   |
| 404  | `NOT_FOUND`                       | Not Found                                   |
| 405  | `METHOD_NOT_ALLOWED`              | Method Not Allowed                          |
| 406  | `NOT_ACCEPTABLE`                  | Not Acceptable                              |
| 407  | `PROXY_AUTHENTICATION_REQUIRED`   | Proxy Authentication Required               |
| 408  | `REQUEST_TIMEOUT`                 | Request Timeout                             |
| 409  | `CONFLICT`                        | Conflict                                    |
| 410  | `GONE`                            | Gone                                        |
| 411  | `LENGTH_REQUIRED`                 | Length Required                             |
| 412  | `PRECONDITION_FAILED`             | Precondition Failed                         |
| 413  | `CONTENT_TOO_LARGE`               | Content Too Large                           |
| 414  | `URI_TOO_LONG`                    | URI Too Long                                |
| 415  | `UNSUPPORTED_MEDIA_TYPE`          | Unsupported Media Type                      |
| 416  | `RANGE_NOT_SATISFIABLE`           | Range Not Satisfiable                       |
| 417  | `EXPECTATION_FAILED`              | Expectation Failed                          |
| 418  | `IM_A_TEAPOT`                     | I'm a teapot                                |
| 419  | `INSUFFICIENT_SPACE_ON_RESOURCE`  | Insufficient Space on Resource (unofficial) |
| 420  | `METHOD_FAILURE`                  | Method Failure (unofficial)                 |
| 421  | `MISDIRECTED_REQUEST`             | Misdirected Request                         |
| 422  | `UNPROCESSABLE_CONTENT`           | Unprocessable Content                       |
| 423  | `LOCKED`                          | Locked                                      |
| 424  | `FAILED_DEPENDENCY`               | Failed Dependency                           |
| 425  | `TOO_EARLY`                       | Too Early                                   |
| 426  | `UPGRADE_REQUIRED`                | Upgrade Required                            |
| 428  | `PRECONDITION_REQUIRED`           | Precondition Required                       |
| 429  | `TOO_MANY_REQUESTS`               | Too Many Requests                           |
| 431  | `REQUEST_HEADER_FIELDS_TOO_LARGE` | Request Header Fields Too Large             |
| 451  | `UNAVAILABLE_FOR_LEGAL_REASONS`   | Unavailable For Legal Reasons               |
| 500  | `INTERNAL_SERVER_ERROR`           | Internal Server Error                       |
| 501  | `NOT_IMPLEMENTED`                 | Not Implemented                             |
| 502  | `BAD_GATEWAY`                     | Bad Gateway                                 |
| 503  | `SERVICE_UNAVAILABLE`             | Service Unavailable                         |
| 504  | `GATEWAY_TIMEOUT`                 | Gateway Timeout                             |
| 505  | `HTTP_VERSION_NOT_SUPPORTED`      | HTTP Version Not Supported                  |
| 506  | `VARIANT_ALSO_NEGOTIATES`         | Variant Also Negotiates                     |
| 507  | `INSUFFICIENT_STORAGE`            | Insufficient Storage                        |
| 508  | `LOOP_DETECTED`                   | Loop Detected                               |
| 510  | `NOT_EXTENDED`                    | Not Extended                                |
| 511  | `NETWORK_AUTHENTICATION_REQUIRED` | Network Authentication Required             |

Every 4xx and 5xx code has an error class in `http-error-kit`: the constant in PascalCase plus `Error` (`NOT_FOUND` is `NotFoundError`, `UNPROCESSABLE_CONTENT` is `UnprocessableContentError`), except `INTERNAL_SERVER_ERROR` (`InternalServerError`), `IM_A_TEAPOT` (`ImATeapotError`) and `HTTP_VERSION_NOT_SUPPORTED` (`HttpVersionNotSupportedError`).
