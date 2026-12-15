// Koa 2 or 3, TypeBox 1 (the "typebox" package).
// npm install koa @koa/bodyparser typebox @wthek/koa-middleware @wthek/typebox-transformer http-error-kit http-response-status-code
import Koa from "koa";
import { bodyParser } from "@koa/bodyparser";
import { Type, type Static } from "typebox";
import { Value } from "typebox/value";
import { KitKoaMiddleware, KitKoaNotFoundHandler } from "@wthek/koa-middleware";
import { KitTypeBoxTransformer } from "@wthek/typebox-transformer";
import { NotFoundError } from "http-error-kit";
import { CREATED } from "http-response-status-code";

const CreateUser = Type.Object({
  name: Type.String({ minLength: 1 }),
  age: Type.Integer({ minimum: 18 }),
});
type User = Static<typeof CreateUser>;

// Invalid input becomes a 400 with the issues, sent by the error handler
function parseCreateUser(data: unknown): User {
  try {
    // Assert reports every issue
    Value.Assert(CreateUser, data);
    return data;
  } catch (err) {
    KitTypeBoxTransformer(err);
  }
}

const users = new Map<string, User>();

const app = new Koa();

// At the top of the stack: every error, then unknown routes
KitKoaMiddleware(app, { log: true, handleUnknownErrors: true });
app.use(KitKoaNotFoundHandler());
app.use(bodyParser());

app.use(async (ctx, next) => {
  const match = ctx.path.match(/^\/users\/([^/]+)$/);
  if (ctx.method === "GET" && match) {
    const user = users.get(match[1]);
    if (!user) throw new NotFoundError(`User ${match[1]} not found`);
    ctx.body = user;
    return;
  }
  if (ctx.method === "POST" && ctx.path === "/users") {
    const user = parseCreateUser(ctx.request.body);
    const id = String(users.size + 1);
    users.set(id, user);
    ctx.status = CREATED;
    ctx.body = { id, ...user };
    return;
  }
  await next();
});

app.listen(Number(process.env.PORT ?? 3000));
