# NestJS with @wthek/nestjs-middleware

NestJS 8 to 11 on the Express or Fastify adapter, Node.js 18 or later.

```bash
npm install @wthek/nestjs-middleware http-error-kit
```

## Setup in `main.ts`

`KitNestJsMiddleware(app, opts)` registers `KitNestJsExceptionFilter` as a global exception filter.

```typescript
import "reflect-metadata";
import { Controller, Get, Module, Param } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { KitNestJsMiddleware } from "@wthek/nestjs-middleware";
import { NotFoundError } from "http-error-kit";

@Controller("users")
class UsersController {
  @Get(":id")
  find(@Param("id") id: string) {
    throw new NotFoundError(`User ${id} not found`);
  }
}

@Module({ controllers: [UsersController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  KitNestJsMiddleware(app, { log: true, handleUnknownErrors: true });
  await app.listen(3000);
}
bootstrap();
```

## Setup as a provider

To register the filter in a module instead (it then applies in e2e tests that build the module without `main.ts`), provide it as `APP_FILTER`:

```typescript
import { Module } from "@nestjs/common";
import { APP_FILTER, HttpAdapterHost } from "@nestjs/core";
import { KitNestJsExceptionFilter } from "@wthek/nestjs-middleware";

@Module({
  providers: [
    {
      provide: APP_FILTER,
      useFactory: (host: HttpAdapterHost) =>
        new KitNestJsExceptionFilter(
          { log: true, handleUnknownErrors: true },
          host.httpAdapter,
        ),
      inject: [HttpAdapterHost],
    },
  ],
})
export class AppModule {}
```

The class is `KitNestJsExceptionFilter`. There is no `KitExceptionFilter`.

## Validation with Zod

A pipe that throws through the transformer:

```typescript
import { Body, Controller, Post, type PipeTransform } from "@nestjs/common";
import { z } from "zod";
import { KitZodTransformer } from "@wthek/zod-transformer";

class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: z.ZodType<T>) {}

  transform(value: unknown): T {
    try {
      return this.schema.parse(value);
    } catch (err) {
      KitZodTransformer(err);
    }
  }
}

const CreateUser = z.object({ name: z.string().min(1) });

@Controller("users")
export class UsersController {
  @Post()
  create(@Body(new ZodPipe(CreateUser)) body: z.infer<typeof CreateUser>) {
    return body;
  }
}
```

## Options

| Option                | Type                                                  | Default | Effect                                                                                  |
| --------------------- | ----------------------------------------------------- | ------- | --------------------------------------------------------------------------------------- |
| `handleUnknownErrors` | `boolean`                                             | `false` | Unknown errors get a 500 in the kit's format; Nest's `HttpException`s keep their status |
| `log`                 | `boolean \| ((error: unknown, req: unknown) => void)` | `false` | `true` logs with Nest's `Logger`; a function receives the original error                |

## What the filter does

- Kit errors thrown in controllers, guards, pipes and interceptors: their status, headers and body.
- With `handleUnknownErrors`: an `HttpException` keeps its status in the kit's format, with its message when 4xx. `ValidationPipe` messages become `details.issues` (or `invalidParams`). Unknown routes are answered as a kit 404.
- Decorators need `experimentalDecorators` and `emitDecoratorMetadata` in `tsconfig.json`, as in every NestJS project.
