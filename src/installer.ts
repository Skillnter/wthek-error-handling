import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { IInstallOptions } from "./types";

/**
 * Name of the skill, and of the folder it is installed in.
 */
export const SKILL_NAME = "wthek-error-handling";

/**
 * Path to package root directory.
 */
export const PKG_ROOT: string = path.resolve(__dirname, "..");

/**
 * Path to source skill directory inside package.
 */
export const SOURCE_SKILL_DIR: string = path.join(
  PKG_ROOT,
  "skills",
  SKILL_NAME,
);

/**
 * Path to plugin.json manifest inside package.
 */
export const SOURCE_PLUGIN_JSON: string = path.join(PKG_ROOT, "plugin.json");

/**
 * Recursively copies a directory and its contents from source to destination.
 *
 * @param {string} src - Source directory path to copy from.
 * @param {string} dest - Destination directory path to copy into.
 * @returns {void} No return value.
 */
export const copyDirRecursive = (src: string, dest: string): void => {
  if (!fs.existsSync(src)) {
    return;
  }
  const resolvedDest = path.resolve(dest);
  fs.mkdirSync(resolvedDest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.resolve(resolvedDest, entry.name);

    if (
      !destPath.startsWith(resolvedDest + path.sep) &&
      destPath !== resolvedDest
    ) {
      throw new Error(`Path traversal detected: ${destPath}`);
    }

    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
};

/**
 * Throws when a destination path contains a NUL byte or a `..` segment.
 *
 * @param {string} dest - Destination path to check.
 * @returns {void} No return value.
 */
export const assertSafeDest = (dest: string): void => {
  if (dest.includes("\0") || dest.split(/[/\\]/).includes("..")) {
    throw new Error(
      "Invalid destination path: directory traversal is not allowed",
    );
  }
};

/**
 * Resolves destination directory for installation based on provided options.
 *
 * @param {IInstallOptions} [options] - Configuration options determining installation target.
 * @returns {string} Absolute path to resolved target installation directory.
 */
export const resolveTargetDir = (options?: IInstallOptions): string => {
  if (options?.dest) {
    assertSafeDest(options.dest);
    return path.resolve(process.cwd(), options.dest);
  }
  if (options?.antigravity) {
    return path.join(os.homedir(), ".gemini", "config", "plugins", SKILL_NAME);
  }
  if (options?.global) {
    return path.join(os.homedir(), ".claude", "skills", SKILL_NAME);
  }
  if (options?.github) {
    return path.join(process.cwd(), ".github", "skills", SKILL_NAME);
  }
  if (options?.agents) {
    return path.join(process.cwd(), ".agents", "skills", SKILL_NAME);
  }
  return path.join(process.cwd(), ".claude", "skills", SKILL_NAME);
};

/**
 * Installs the skill into the target directory. An Antigravity install is a
 * plugin: `plugin.json` plus the skill in `skills/wthek-error-handling`.
 * Existing files with the same names are overwritten.
 *
 * @param {IInstallOptions} [options] - Optional settings controlling target directory location.
 * @returns {string} Absolute path where skill files were installed.
 *
 * @example
 * ```typescript
 * import { installSkill } from "@wthek/error-handling";
 *
 * const installedPath = installSkill();
 * console.log(`Installed to ${installedPath}`);
 * ```
 */
export const installSkill = (options?: IInstallOptions): string => {
  const targetDir = resolveTargetDir(options);

  if (options?.antigravity && !options.dest) {
    fs.mkdirSync(targetDir, { recursive: true });
    if (fs.existsSync(SOURCE_PLUGIN_JSON)) {
      fs.copyFileSync(SOURCE_PLUGIN_JSON, path.join(targetDir, "plugin.json"));
    }
    copyDirRecursive(
      SOURCE_SKILL_DIR,
      path.join(targetDir, "skills", SKILL_NAME),
    );
  } else {
    copyDirRecursive(SOURCE_SKILL_DIR, targetDir);
  }

  return targetDir;
};
