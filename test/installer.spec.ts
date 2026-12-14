import * as fs from "fs";
import * as path from "path";
import * as os from "os";

jest.mock("os", () => {
  const actual = jest.requireActual("os");
  return { ...actual, homedir: jest.fn(() => actual.homedir()) };
});

jest.mock("fs", () => {
  const actual = jest.requireActual("fs");
  return {
    ...actual,
    existsSync: jest.fn((p: unknown) => actual.existsSync(p)),
    readdirSync: jest.fn((...args: unknown[]) =>
      (actual.readdirSync as (...a: unknown[]) => unknown)(...args),
    ),
  };
});

import {
  assertSafeDest,
  copyDirRecursive,
  installSkill,
  resolveTargetDir,
  SKILL_NAME,
  SOURCE_SKILL_DIR,
} from "../src/installer";

describe("installer", () => {
  let tmpDir: string;
  let cwd: jest.SpyInstance;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "wthek-installer-"));
    cwd = jest.spyOn(process, "cwd").mockReturnValue(tmpDir);
    (os.homedir as jest.Mock).mockReturnValue(path.join(tmpDir, "home"));
  });

  afterEach(() => {
    cwd.mockRestore();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe("resolveTargetDir", () => {
    it("defaults to .claude/skills in the current directory", () => {
      expect(resolveTargetDir()).toBe(
        path.join(tmpDir, ".claude", "skills", SKILL_NAME),
      );
      expect(resolveTargetDir({})).toBe(
        path.join(tmpDir, ".claude", "skills", SKILL_NAME),
      );
    });

    it("resolves each target", () => {
      const home = path.join(tmpDir, "home");
      expect(resolveTargetDir({ global: true })).toBe(
        path.join(home, ".claude", "skills", SKILL_NAME),
      );
      expect(resolveTargetDir({ antigravity: true })).toBe(
        path.join(home, ".gemini", "config", "plugins", SKILL_NAME),
      );
      expect(resolveTargetDir({ github: true })).toBe(
        path.join(tmpDir, ".github", "skills", SKILL_NAME),
      );
      expect(resolveTargetDir({ agents: true })).toBe(
        path.join(tmpDir, ".agents", "skills", SKILL_NAME),
      );
      expect(resolveTargetDir({ dest: "custom/dir" })).toBe(
        path.join(tmpDir, "custom", "dir"),
      );
    });

    it("prefers dest, then antigravity, global, github and agents", () => {
      const all = {
        dest: "d",
        antigravity: true,
        global: true,
        github: true,
        agents: true,
      };
      expect(resolveTargetDir(all)).toBe(path.join(tmpDir, "d"));
      expect(resolveTargetDir({ ...all, dest: undefined })).toContain(
        ".gemini",
      );
      expect(
        resolveTargetDir({ global: true, github: true, agents: true }),
      ).toContain(".claude");
      expect(resolveTargetDir({ github: true, agents: true })).toContain(
        ".github",
      );
    });

    it("rejects traversal and NUL bytes in dest", () => {
      expect(() => resolveTargetDir({ dest: "../out" })).toThrow(
        "directory traversal is not allowed",
      );
      expect(() => resolveTargetDir({ dest: "a\\..\\b" })).toThrow();
      expect(() => resolveTargetDir({ dest: "bad\0" })).toThrow();
      expect(() => assertSafeDest("ok/dir")).not.toThrow();
    });
  });

  describe("copyDirRecursive", () => {
    it("copies nested files", () => {
      const src = path.join(tmpDir, "src");
      fs.mkdirSync(path.join(src, "nested"), { recursive: true });
      fs.writeFileSync(path.join(src, "a.md"), "a");
      fs.writeFileSync(path.join(src, "nested", "b.md"), "b");
      copyDirRecursive(src, path.join(tmpDir, "out"));
      expect(fs.readFileSync(path.join(tmpDir, "out", "a.md"), "utf8")).toBe(
        "a",
      );
      expect(
        fs.readFileSync(path.join(tmpDir, "out", "nested", "b.md"), "utf8"),
      ).toBe("b");
    });

    it("does nothing when the source is missing", () => {
      copyDirRecursive(path.join(tmpDir, "missing"), path.join(tmpDir, "out"));
      expect(fs.existsSync(path.join(tmpDir, "out"))).toBe(false);
    });

    it("refuses an entry name that leaves the destination", () => {
      const src = path.join(tmpDir, "src");
      fs.mkdirSync(src);
      (fs.readdirSync as jest.Mock).mockReturnValueOnce([
        { name: "../escape", isDirectory: () => false },
      ]);
      expect(() => copyDirRecursive(src, path.join(tmpDir, "out"))).toThrow(
        "Path traversal detected",
      );
    });
  });

  describe("installSkill", () => {
    it("installs SKILL.md, references and examples to .claude/skills", () => {
      const target = installSkill();
      expect(target).toBe(path.join(tmpDir, ".claude", "skills", SKILL_NAME));
      for (const rel of [
        "SKILL.md",
        "references/express.md",
        "references/upgrading.md",
        "examples/express-zod.ts",
      ]) {
        expect(fs.existsSync(path.join(target, rel))).toBe(true);
      }
      expect(fs.readFileSync(path.join(target, "SKILL.md"), "utf8")).toBe(
        fs.readFileSync(path.join(SOURCE_SKILL_DIR, "SKILL.md"), "utf8"),
      );
    });

    it("installs an Antigravity plugin with plugin.json", () => {
      const target = installSkill({ antigravity: true });
      expect(fs.existsSync(path.join(target, "plugin.json"))).toBe(true);
      expect(
        fs.existsSync(path.join(target, "skills", SKILL_NAME, "SKILL.md")),
      ).toBe(true);
    });

    it("installs only the skill when dest is given with antigravity", () => {
      const target = installSkill({ antigravity: true, dest: "plain" });
      expect(fs.existsSync(path.join(target, "SKILL.md"))).toBe(true);
      expect(fs.existsSync(path.join(target, "plugin.json"))).toBe(false);
    });

    it("skips plugin.json when the package has none", () => {
      const actual = jest.requireActual("fs");
      (fs.existsSync as jest.Mock).mockImplementation((p: unknown) =>
        String(p).endsWith("plugin.json") ? false : actual.existsSync(p),
      );
      const target = installSkill({ antigravity: true });
      (fs.existsSync as jest.Mock).mockImplementation((p: unknown) =>
        actual.existsSync(p),
      );
      expect(fs.existsSync(path.join(target, "plugin.json"))).toBe(false);
    });
  });
});
