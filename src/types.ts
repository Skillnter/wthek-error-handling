/**
 * @typedef {Object} IWthekPluginManifest
 * @property {string} name - Unique identifier of the plugin.
 * @property {string} displayName - Human-friendly label for presentation in UI.
 * @property {string} description - Brief summary of what the plugin does.
 * @property {string[]} suggestedPrompts - Starter prompts suggested for UI card layouts.
 *
 * @example
 * ```typescript
 * import { IWthekPluginManifest } from "@wthek/error-handling";
 *
 * const manifest: IWthekPluginManifest = {
 *   name: "wthek-error-handling",
 *   displayName: "WTHek Error Handling",
 *   description: "Standardized error handling",
 *   suggestedPrompts: ["Audit error handling"],
 * };
 * ```
 */
export interface IWthekPluginManifest {
  name: string;
  displayName: string;
  description: string;
  suggestedPrompts: string[];
}

/**
 * Where to install the skill. With no option set, it goes to
 * `.claude/skills/wthek-error-handling` in the current directory, where
 * Claude Code finds it. When several are set, `dest` wins, then
 * `antigravity`, `global`, `github` and `agents`.
 *
 * @typedef {Object} IInstallOptions
 * @property {string} [dest] - Custom destination directory, relative to the current directory.
 * @property {boolean} [antigravity] - Install as an Antigravity plugin in `~/.gemini/config/plugins/wthek-error-handling`.
 * @property {boolean} [global] - Install for every project in `~/.claude/skills/wthek-error-handling`.
 * @property {boolean} [github] - Install into `.github/skills/wthek-error-handling` (GitHub Copilot).
 * @property {boolean} [agents] - Install into `.agents/skills/wthek-error-handling` (agents that read `.agents/skills`).
 *
 * @example
 * ```typescript
 * import { IInstallOptions, installSkill } from "@wthek/error-handling";
 *
 * const options: IInstallOptions = { global: true };
 * installSkill(options);
 * ```
 */
export interface IInstallOptions {
  dest?: string;
  antigravity?: boolean;
  global?: boolean;
  github?: boolean;
  agents?: boolean;
}
