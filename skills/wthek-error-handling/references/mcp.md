# MCP servers, MCP clients and the @wthek/mcp server

## Tool errors with @wthek/mcp-error-formatter

```bash
npm install @wthek/mcp-error-formatter http-error-kit
```

### In an MCP server

Return `toMcpToolResult(err)` from each tool's `catch`. The result has `isError: true`, a readable text (`[HTTP 404] User 42 not found`) and `_meta.error` with `status`, `code`, `category`, `retryable` and `recoveryHint`, so the agent knows whether to retry or change its input. It is assignable to the SDK's `CallToolResult` without a cast.

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { toMcpToolResult } from "@wthek/mcp-error-formatter";
import { NotFoundError } from "http-error-kit";

const server = new McpServer({ name: "my-server", version: "1.0.0" });

server.registerTool(
  "get_user",
  { description: "Get a user by id", inputSchema: { id: z.string() } },
  async ({ id }) => {
    try {
      throw new NotFoundError(`User ${id} not found`);
    } catch (err) {
      console.error(err);
      return toMcpToolResult(err);
    }
  },
);

await server.connect(new StdioServerTransport());
```

- Only kit errors, and 4xx errors with `expose: true` (from `http-errors`, for example), keep their message. Anything else becomes `[HTTP 500] Internal Server Error`: log the original before returning.
- Tool input is validated by the SDK from `inputSchema`; no validation transformer is needed.
- `toMcpProtocolError(err)` returns a JSON-RPC error, `{ code, message }`, for protocol-level failures: 400 maps to `-32602` (invalid params), 404 to `-32004`, 503 to `-32603`. In a tool result, a 503 has the category `UNAVAILABLE` and is retryable.

### In an API that calls an MCP server

`fromMcpError()` turns a failed tool call into a kit error; your framework's adapter sends the HTTP response.

```typescript
import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { fromMcpError } from "@wthek/mcp-error-formatter";

export async function getUser(mcpClient: Client, id: string) {
  try {
    const result = await mcpClient.callTool({
      name: "get_user",
      arguments: { id },
    });
    if (result.isError) {
      // 400, 404, 409, 410 and 422 pass through; other failures become 502, 503 or 504
      throw fromMcpError(result);
    }
    return result.structuredContent;
  } catch (err) {
    // Network failures, timeouts and protocol errors; errors converted above are returned unchanged
    throw fromMcpError(err);
  }
}
```

Options: `exposeUpstreamMessage: true` forwards upstream 5xx messages, `passthroughStatuses` changes which upstream statuses pass through.

## The @wthek/mcp server for coding agents

`@wthek/mcp` is a local MCP server with tools for HTTP status lookups, tested framework recipes and an audit of error handling code. Claude Code:

```bash
npm install --save-dev @wthek/mcp
claude mcp add wthek -- npx @wthek/mcp
```

Other clients (Cursor `.cursor/mcp.json`, Claude Desktop, Antigravity):

```json
{
  "mcpServers": {
    "wthek": {
      "command": "npx",
      "args": ["@wthek/mcp"]
    }
  }
}
```

Install the package before running it, rather than `npx -y`, so no unreviewed package runs on its own.

| Tool                          | Use                                                                                                                                                        |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lookup_http_status`          | A code, constant or class name (`404`, `NOT_FOUND`, `NotFoundError`, "payload too large"): phrase, RFC, class, headers                                     |
| `list_http_statuses`          | Codes by class (`4xx`, `5xx`, ...)                                                                                                                         |
| `recommend_http_status`       | The status for a situation in words ("user exceeded the rate limit")                                                                                       |
| `detect_project_setup`        | Reads a `package.json`: framework, validator and the packages to install                                                                                   |
| `get_framework_recipe`        | A tested setup for a framework and validator, with packages and steps                                                                                      |
| `list_supported_integrations` | Every framework and validator with a recipe                                                                                                                |
| `check_error_response`        | Checks a response (status, headers, body): missing `WWW-Authenticate`, `Allow` or `Retry-After`, leaked stack traces or internals, invalid Problem Details |
| `audit_error_handling`        | Finds manual error responses, swallowed or empty catches, thrown literals, stack leaks, missing `headersSent` checks and magic status codes                |

`audit_error_handling` reads the code; it ignores comments and strings and checks each catch block, handler and function on its own. Treat its findings as a review aid, not a compiler.
