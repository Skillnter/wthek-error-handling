// Fastify 4 or 5, Zod.
// npm install fastify zod @wthek/fastify-middleware @wthek/zod-transformer http-error-kit http-response-status-code
import Fastify from "fastify";
import { z } from "zod";
import {
  KitFastifyMiddleware,
  KitFastifyNotFoundHandler,
} from "@wthek/fastify-middleware";
import { KitZodTransformer } from "@wthek/zod-transformer";
import { NotFoundError } from "http-error-kit";
import { CREATED } from "http-response-status-code";

const CreateUser = z.object({
  name: z.string().min(1),
  age: z.number().int().min(18),
});

// Invalid input becomes a 400 with the issues, sent by the error handler
function parseCreateUser(data: unknown) {
  try {
    return CreateUser.parse(data);
  } catch (err) {
    KitZodTransformer(err);
  }
}

const users = new Map<string, z.infer<typeof CreateUser>>();

const app = Fastify();

// Before the routes: every error, then unknown routes
KitFastifyMiddleware(app, { log: true, handleUnknownErrors: true });
app.setNotFoundHandler(KitFastifyNotFoundHandler());

app.get<{ Params: { id: string } }>("/users/:id", async (request) => {
  const user = users.get(request.params.id);
  if (!user) throw new NotFoundError(`User ${request.params.id} not found`);
  return user;
});

app.post("/users", async (request, reply) => {
  const user = parseCreateUser(request.body);
  const id = String(users.size + 1);
  users.set(id, user);
  return reply.code(CREATED).send({ id, ...user });
});

app.listen({ port: Number(process.env.PORT ?? 3000) });
