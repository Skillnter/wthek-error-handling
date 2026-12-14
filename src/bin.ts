#!/usr/bin/env node

import { assertSafeDest, installSkill } from "./installer";
import { IInstallOptions } from "./types";

/**
 * Flags that choose where the skill is installed, and the option each sets.
 */
const TARGET_FLAGS: Record<
  string,
  "workspace" | "global" | "agents" | "github" | "antigravity"
> = {
  "--workspace": "workspace",
  "-w": "workspace",
  "--global": "global",
  "-g": "global",
  "--agents": "agents",
  "--github": "github",
  "--antigravity": "antigravity",
};

/**
 * Writes a line to standard output, so the output can be piped or redirected.
 *
 * @param {string} text - Text to write.
 * @returns {void} No return value.
 */
export const writeOut = (text: string): void => {
  process.stdout.write(text + "\n");
};

/**
 * Prints CLI usage instructions and options to standard output.
 *
 * @returns {void} No return value.
 *
 * @example
 * ```typescript
 * import { printHelp } from "./bin";
 *
 * printHelp();
 * ```
 */
export const printHelp = (): void => {
  writeOut(`
@wthek/error-handling: installs the wthek-error-handling agent skill

Usage:
  npx @wthek/error-handling [install] [option]

Options (choose one target):
  --workspace, -w   .claude/skills/wthek-error-handling in this project (default; Claude Code)
  --global, -g      ~/.claude/skills/wthek-error-handling, for every project (Claude Code)
  --agents          .agents/skills/wthek-error-handling (Cursor, Codex and other agents that read .agents/skills)
  --github          .github/skills/wthek-error-handling (GitHub Copilot)
  --antigravity     ~/.gemini/config/plugins/wthek-error-handling, as an Antigravity plugin
  --dest <path>     A directory of your choice, relative to this one
  --help, -h        Show this help

Examples:
  npx @wthek/error-handling
  npx @wthek/error-handling --global
  npx @wthek/error-handling --dest ./my-skills/wthek-error-handling`);
};

/**
 * Reads the path after `--dest`.
 *
 * @param {string | undefined} dest - The argument after `--dest`.
 * @returns {string} The path.
 * @throws {Error} When the path is missing, is another option, or contains `..`.
 */
const readDest = (dest: string | undefined): string => {
  if (!dest || dest.startsWith("-")) {
    throw new Error("--dest needs a directory path");
  }
  assertSafeDest(dest);
  return dest;
};

/**
 * Returns the target a flag selects, from the flag table's own keys only.
 *
 * @param {string} arg - A command-line argument.
 * @returns {string} The target.
 * @throws {Error} For an unknown option.
 */
const targetOf = (arg: string): (typeof TARGET_FLAGS)[string] => {
  if (!Object.prototype.hasOwnProperty.call(TARGET_FLAGS, arg)) {
    throw new Error(`Unknown option: ${arg} (see --help)`);
  }
  return TARGET_FLAGS[arg];
};

/**
 * Parses command-line arguments into installation options.
 *
 * @param {string[]} args - Command line arguments passed to process.
 * @returns {IInstallOptions} Parsed installation options object.
 * @throws {Error} For an unknown option, `--dest` without a path or with `..`, or more than one target.
 *
 * @example
 * ```typescript
 * import { parseArgs } from "./bin";
 *
 * const options = parseArgs(["--global"]);
 * console.log(options.global); // true
 * ```
 */
export const parseArgs = (args: string[]): IInstallOptions => {
  const options: IInstallOptions = {};
  const targets: string[] = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "install" && i === 0) continue;
    targets.push(arg);
    if (arg === "--dest") {
      options.dest = readDest(args[++i]);
      continue;
    }
    const target = targetOf(arg);
    if (target !== "workspace") options[target] = true;
  }

  if (new Set(targets).size > 1) {
    throw new Error(`Choose one target, not ${targets.join(" and ")}`);
  }
  return options;
};

/**
 * Prints the result of an installation.
 *
 * @param {string} target - Directory the skill was installed in.
 * @returns {void} No return value.
 */
export const printSuccess = (target: string): void => {
  writeOut(`Installed the wthek-error-handling skill in ${target}

The skill covers error handling with the @wthek 2.x packages, http-error-kit
and http-response-status-code: Express, Fastify, Hono, Koa, NestJS, Restify,
Next.js, Cloudflare Workers, Elysia, Oak, GraphQL, tRPC, Connect RPC and MCP.
Agents load it when a task involves error handling.

Source and issues: https://github.com/Skillnter/wthek-error-handling
Sponsor:           https://github.com/sponsors/Skillnter`);
};

/**
 * Runs the CLI with the process arguments. Sets `process.exitCode` to 1 on failure.
 *
 * @param {string[]} [args] - Arguments; defaults to `process.argv.slice(2)`.
 * @returns {void} No return value.
 */
export const runCli = (args: string[] = process.argv.slice(2)): void => {
  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    return;
  }

  try {
    const targetDir = installSkill(parseArgs(args));
    printSuccess(targetDir);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Installation failed: ${message}\n`);
    process.exitCode = 1;
  }
};

/* istanbul ignore next */
if (require.main === module) {
  runCli();
}
