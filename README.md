# WTHek Error Handling: Agent Skill

An agent skill that teaches AI coding assistants (Claude Code, Cursor, GitHub Copilot, Antigravity and others) to add, review and upgrade HTTP error handling with the `@wthek` 2.x packages, [`http-error-kit`](https://www.npmjs.com/package/http-error-kit) and [`http-response-status-code`](https://www.npmjs.com/package/http-response-status-code): error middleware, unknown routes, RFC 9457 Problem Details, status codes, validation errors and MCP tool errors.

Every code block in the skill is type-checked, and the example apps are run against the 2.x packages before each release.

[![npm version](https://img.shields.io/npm/v/%40wthek%2Ferror-handling.svg)](https://www.npmjs.com/package/@wthek/error-handling)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![GitHub Workflow](https://img.shields.io/github/actions/workflow/status/Skillnter/wthek-error-handling/main.yml?branch=main)](https://github.com/Skillnter/wthek-error-handling/actions)
[![Socket Badge](https://socket.dev/api/badge/npm/package/@wthek/error-handling/)](https://socket.dev/npm/package/@wthek/error-handling/overview/)
[![Skills](https://skills.sh/b/Skillnter/wthek-error-handling)](https://skills.sh/Skillnter/wthek-error-handling)
![Antigravity Plugin](https://img.shields.io/badge/Antigravity-Plugin_Included-4285F4?logo=google&logoColor=white)
![Agent Skills](https://img.shields.io/badge/Agent_Skills-Format-0F766E?logo=githubcopilot&logoColor=white)
![MCP](https://img.shields.io/badge/MCP-Error_Handling-2563EB?logo=protocols.io&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-000000?logo=bun&logoColor=white)
![Deno](https://img.shields.io/badge/Deno-000000?logo=deno&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare%20Workers-F38020?logo=cloudflareworkers&logoColor=white)
![RFC 9110](https://img.shields.io/badge/RFC%209110-HTTP%20Semantics-6366f1)
![RFC 9457](https://img.shields.io/badge/RFC%209457-Problem%20Details-6366f1)
[![Docs](https://img.shields.io/badge/Docs-wthek.dev-0ea5e9)](https://skillnter.github.io/wthek-dev/)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-121013?logo=github&logoColor=white)](https://skillnter.github.io/wthek-error-handling/)
[![Github Sponsors](https://img.shields.io/badge/GitHub%20Sponsors-30363D?&logo=GitHub-Sponsors&logoColor=EA4AAA)](https://github.com/sponsors/Skillnter)
[![Open Collective](https://img.shields.io/badge/Open%20Collective-3385FF?logo=open-collective&logoColor=white)](https://opencollective.com/skillnter)
[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?&logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/skillnter)
[![Patreon](https://img.shields.io/badge/Patreon-F96854?logo=patreon&logoColor=white)](https://www.patreon.com/skillnter)
[![PayPal](https://img.shields.io/badge/PayPal-003087?logo=paypal&logoColor=fff)](https://www.paypal.me/skillnte)

## What the skill covers

- **Frameworks:** Express, Fastify, Hono, Koa, NestJS, Restify, Next.js (route handlers and server actions), Cloudflare Workers, Elysia (Bun) and Oak (Deno, Node.js).
- **Protocols:** GraphQL (Apollo Server, GraphQL Yoga), tRPC, Connect RPC, and MCP servers and clients.
- **Validation:** Zod, Valibot and TypeBox, with issues that never echo the request.
- **Formats:** the default JSON format, RFC 9457 Problem Details (`application/problem+json`) and custom formatters.
- **Status codes:** RFC 9110 names and the non-throwing helpers of `http-response-status-code` 2.x.
- **Upgrading from 1.x:** renamed classes and constants, the new Problem Details shape and what changed in each adapter.

With the skill, an agent picks the right packages from `package.json`, registers the error and not-found handlers in the right place, turns on `handleUnknownErrors` so unknown errors are masked, replaces hand-written error responses with thrown error classes, and checks the result against a checklist.

## Installation

```bash
npx @wthek/error-handling
```

This copies the skill to `.claude/skills/wthek-error-handling` in the current project, where Claude Code loads it when a task involves error handling. Commit the folder so everyone on the project gets it.

| Command                                   | Installs to                                                                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `npx @wthek/error-handling`               | `.claude/skills/wthek-error-handling` (Claude Code, this project)                                 |
| `npx @wthek/error-handling --global`      | `~/.claude/skills/wthek-error-handling` (Claude Code, every project)                              |
| `npx @wthek/error-handling --agents`      | `.agents/skills/wthek-error-handling` (Cursor, Codex and other agents that read `.agents/skills`) |
| `npx @wthek/error-handling --github`      | `.github/skills/wthek-error-handling` (GitHub Copilot)                                            |
| `npx @wthek/error-handling --antigravity` | `~/.gemini/config/plugins/wthek-error-handling`, as an Antigravity plugin                         |
| `npx @wthek/error-handling --dest <path>` | A directory of your choice                                                                        |

Choose one target per run. Run it again after upgrading the package to update the installed copy. Output goes to standard output and errors to standard error, so the command works in scripts and CI; it exits with code 1 when the install fails.

### As a dev dependency

```bash
npm install -D @wthek/error-handling
npx wthek-error-handling
```

### Programmatic use

```typescript
import {
  getPluginManifest,
  getSkillPath,
  installSkill,
} from "@wthek/error-handling";

console.log(getSkillPath()); // the bundled skill folder
console.log(getPluginManifest().name); // "wthek-error-handling"

const target = installSkill({ global: true }); // same targets as the CLI
console.log(`Installed in ${target}`);
```

`installSkill(options)` takes `dest`, `antigravity`, `global`, `github` or `agents`; with none, it installs to `.claude/skills/wthek-error-handling`.

### Antigravity from the repository

The repository root is an Antigravity plugin (`plugin.json`):

```bash
git clone https://github.com/Skillnter/wthek-error-handling.git ~/.gemini/config/plugins/wthek-error-handling
```

## Contents

```text
skills/wthek-error-handling/
├── SKILL.md                 # Workflow, package matrix, rules, response formats, checklist
├── references/
│   ├── express.md  fastify.md  hono.md  koa.md  nestjs.md  restify.md
│   ├── edge-runtimes.md     # Next.js, Cloudflare Workers, Elysia, Oak
│   ├── protocols.md         # GraphQL, tRPC, Connect RPC
│   ├── mcp.md               # MCP tool errors and the @wthek/mcp server
│   ├── zod.md  valibot.md  typebox.md
│   ├── formatters.md        # Formats and RFC 9457 Problem Details
│   ├── status-codes.md      # http-response-status-code 2.x
│   └── upgrading.md         # From 1.x to 2.x
└── examples/                # Complete apps: express-zod, fastify-zod, hono-valibot, koa-typebox
```

## Packages the skill uses

| Need                      | Package                                                                                                                                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Error classes and formats | [`http-error-kit`](https://www.npmjs.com/package/http-error-kit)                                                                                                                   |
| Status codes              | [`http-response-status-code`](https://www.npmjs.com/package/http-response-status-code)                                                                                             |
| Express                   | [`@wthek/express-middleware`](https://www.npmjs.com/package/@wthek/express-middleware)                                                                                             |
| Fastify                   | [`@wthek/fastify-middleware`](https://www.npmjs.com/package/@wthek/fastify-middleware)                                                                                             |
| Hono                      | [`@wthek/hono-middleware`](https://www.npmjs.com/package/@wthek/hono-middleware)                                                                                                   |
| Koa                       | [`@wthek/koa-middleware`](https://www.npmjs.com/package/@wthek/koa-middleware)                                                                                                     |
| NestJS                    | [`@wthek/nestjs-middleware`](https://www.npmjs.com/package/@wthek/nestjs-middleware)                                                                                               |
| Restify                   | [`@wthek/restify-middleware`](https://www.npmjs.com/package/@wthek/restify-middleware)                                                                                             |
| Next.js                   | [`@wthek/next-error-handler`](https://www.npmjs.com/package/@wthek/next-error-handler)                                                                                             |
| Cloudflare Workers        | [`@wthek/workers-middleware`](https://www.npmjs.com/package/@wthek/workers-middleware)                                                                                             |
| Elysia                    | [`@wthek/elysia-middleware`](https://www.npmjs.com/package/@wthek/elysia-middleware)                                                                                               |
| Oak                       | [`@wthek/oak-middleware`](https://www.npmjs.com/package/@wthek/oak-middleware)                                                                                                     |
| GraphQL                   | [`@wthek/graphql-error-formatter`](https://www.npmjs.com/package/@wthek/graphql-error-formatter)                                                                                   |
| tRPC                      | [`@wthek/trpc-transformer`](https://www.npmjs.com/package/@wthek/trpc-transformer)                                                                                                 |
| Connect RPC               | [`@wthek/connect-interceptor`](https://www.npmjs.com/package/@wthek/connect-interceptor)                                                                                           |
| Zod                       | [`@wthek/zod-transformer`](https://www.npmjs.com/package/@wthek/zod-transformer), [`@wthek/zod-express-interceptor`](https://www.npmjs.com/package/@wthek/zod-express-interceptor) |
| Valibot                   | [`@wthek/valibot-transformer`](https://www.npmjs.com/package/@wthek/valibot-transformer)                                                                                           |
| TypeBox                   | [`@wthek/typebox-transformer`](https://www.npmjs.com/package/@wthek/typebox-transformer)                                                                                           |
| MCP tool errors           | [`@wthek/mcp-error-formatter`](https://www.npmjs.com/package/@wthek/mcp-error-formatter)                                                                                           |
| MCP server for agents     | [`@wthek/mcp`](https://www.npmjs.com/package/@wthek/mcp)                                                                                                                           |

The skill is for the 2.x line of these packages. For a project still on 1.x, it upgrades them all together first.

## Agents without skill support

Point the agent at the installed skill from its rules file (`.cursorrules`, `.github/copilot-instructions.md`, `AGENTS.md`):

```markdown
### Error handling

- Follow `.agents/skills/wthek-error-handling/SKILL.md` and its references for HTTP error handling.
- Throw error classes from `http-error-kit`; don't set error statuses on the response by hand.
- Register the @wthek adapter's error and not-found handlers with `handleUnknownErrors: true`.
- Use status constants from `http-response-status-code`.
```

## Migrating from 1.x

- The default install folder is `.claude/skills/wthek-error-handling` (1.x: `.agents/skills`). Pass `--agents` for the old folder.
- `--global` installs for Claude Code in `~/.claude/skills`. The Antigravity plugin install that 1.x did with `--global` is now `--antigravity`; `installSkill({ global: true })` changed the same way.
- Unknown options and a second target are errors (1.x ignored them), and output goes to standard output instead of the terminal device.
- The skill teaches the 2.x packages. Run `npx @wthek/error-handling` again to replace an installed 1.x copy.

---

## Author

The original author of the project is [Himanshu Bansal][skillnter]

## Sponsorship & Support

`@wthek/error-handling` is free and open source. If it saves you time, here is how you can support its development.

### For companies

- **Sponsor the project:** [GitHub Sponsors](https://github.com/sponsors/Skillnter). Company sponsors get their logo in this README.
- **Enterprise support:** available as part of the [Tidelift Subscription](https://tidelift.com/funding/github/npm/@wthek/error-handling). Tidelift gives you commercial support and maintenance for the open-source dependencies you use, and pays the maintainers of the exact packages you depend on.

### For individuals

- [GitHub Sponsors](https://github.com/sponsors/Skillnter)
- [Buy Me A Coffee](https://www.buymeacoffee.com/skillnter)
- [PayPal](https://www.paypal.me/skillnte)
- [Patreon](https://www.patreon.com/skillnter)
- [Open Collective](https://opencollective.com/skillnter)

You can also use the following:

![BTC: bc1p22h4nsad5d8ketyhuvf0vyva6unttxwzzqvkty5r839as0mlclgs72d3mf](https://img.shields.io/badge/BTC-bc1p22h4nsad5d8ketyhuvf0vyva6unttxwzzqvkty5r839as0mlclgs72d3mf-brightgreen)

![ETH: 0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889](https://img.shields.io/badge/ETH-0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889-brightgreen)

![BNB: 0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889](https://img.shields.io/badge/BNB-0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889-brightgreen)

## License

`wthek-error-handling` project is open-sourced software licensed under the [MIT license](LICENSE) by [Himanshu Bansal][skillnter].

[skillnter]: https://github.com/Skillnter/
