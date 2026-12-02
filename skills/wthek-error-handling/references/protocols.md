# Modern Protocols Reference (GraphQL, tRPC, ConnectRPC)

Production integration guides for `@wthek/graphql-error-formatter`, `@wthek/trpc-transformer`, and `@wthek/connect-interceptor`.

---

## 1. GraphQL (`@wthek/graphql-error-formatter`)

Resolvers throw `KitHttpError` / `KitGeneralError` directly. GraphQL wraps them in `GraphQLError.originalError`, which `formatGraphQLError` unwraps and maps to standard `extensions.code` (`BAD_USER_INPUT`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `TOO_MANY_REQUESTS`), `extensions.statusCode`, and `extensions.kitError`.

```typescript
import { ApolloServer } from "@apollo/server";
import { formatGraphQLError } from "@wthek/graphql-error-formatter";
import { NotFoundError } from "http-error-kit";

const server = new ApolloServer({
  typeDefs,
  resolvers: {
    Query: {
      user: async (_parent, { id }) => {
        const user = await findUser(id);
        if (!user) throw new NotFoundError("User not found", { id });
        return user;
      },
    },
  },
  formatError: (formattedError, error) =>
    formatGraphQLError(formattedError, error, {
      log: true,
      maskUnknownErrors: true,
    }),
});
```

---

## 2. tRPC (`@wthek/trpc-transformer`)

Use `toTRPCErrorShape` in tRPC middleware or `errorFormatter` to convert `KitHttpError` into `TRPCError` (and preserve the original `cause`), and `fromTRPCError` / `KitTRPCTransformer` when bridging tRPC errors back to HTTP handlers.

```typescript
import { initTRPC, TRPCError } from "@trpc/server";
import { toTRPCErrorShape } from "@wthek/trpc-transformer";

const t = initTRPC.create();

// tRPC middleware that automatically converts thrown KitHttpErrors into TRPCErrors
const withKitErrors = t.middleware(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    const shape = toTRPCErrorShape(error);
    if (shape) {
      throw new TRPCError({
        code: shape.code,
        message: shape.message,
        cause: error,
      });
    }
    throw error;
  }
});

export const publicProcedure = t.procedure.use(withKitErrors);
```

---

## 3. ConnectRPC / gRPC (`@wthek/connect-interceptor`)

Register `KitConnectInterceptor` in your ConnectRPC server `interceptors` array so thrown `KitHttpError` instances map cleanly to `ConnectCode` (`InvalidArgument`, `Unauthenticated`, `PermissionDenied`, `NotFound`, `ResourceExhausted`, etc.). On the client/gateway side, use `fromConnectError` (which extracts `ConnectError.rawMessage` without `[not_found]` prefixes).

```typescript
import { KitConnectInterceptor, fromConnectError } from "@wthek/connect-interceptor";
import { NotFoundError } from "http-error-kit";

// Server interceptor registration:
const interceptors = [
  KitConnectInterceptor({
    log: true,
    handleUnknownErrors: true,
  }),
];

// Inside RPC handler:
async function getUser(req: { id: string }) {
  throw new NotFoundError("User not found", { id: req.id });
}

// Client / API gateway bridge back to HTTP:
try {
  await client.getUser({ id: "123" });
} catch (error) {
  const kitError = fromConnectError(error);
  if (kitError) throw kitError;
  throw error;
}
```
