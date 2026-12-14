// Express 4 or 5, Zod, RFC 9457 Problem Details.
// npm install express zod @wthek/express-middleware @wthek/zod-express-interceptor http-error-kit http-response-status-code
import express from "express";
import { z } from "zod";
import {
  KitExpressMiddleware,
  KitExpressNotFoundHandler,
} from "@wthek/express-middleware";
import { KitZodExpressInterceptor } from "@wthek/zod-express-interceptor";
import { KitHttpErrorConfig, NotFoundError } from "http-error-kit";
import { CREATED } from "http-response-status-code";

// Once, before any error is created
KitHttpErrorConfig.useProblemDetails();

const CreateUser = z.object({
  name: z.string().min(1),
  age: z.number().int().min(18),
});

const users = new Map<string, z.infer<typeof CreateUser>>();

const app = express();
app.use(express.json());

app.get("/users/:id", (req, res) => {
  const user = users.get(req.params.id);
  if (!user) {
    // The third argument becomes the Problem Details "instance"
    throw new NotFoundError(
      `User ${req.params.id} not found`,
      { userId: req.params.id },
      req.originalUrl,
    );
  }
  res.json(user);
});

app.post("/users", (req, res) => {
  const user = CreateUser.parse(req.body);
  const id = String(users.size + 1);
  users.set(id, user);
  res.status(CREATED).json({ id, ...user });
});

// After all routes: Zod errors, unknown routes, then every error
app.use(KitZodExpressInterceptor());
app.use(KitExpressNotFoundHandler());
app.use(KitExpressMiddleware({ log: true, handleUnknownErrors: true }));

app.listen(Number(process.env.PORT ?? 3000));
