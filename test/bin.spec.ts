import * as installer from "../src/installer";
import {
  parseArgs,
  printHelp,
  printSuccess,
  runCli,
  writeOut,
} from "../src/bin";

describe("bin", () => {
  let out: jest.SpyInstance;
  let err: jest.SpyInstance;

  const stdout = () => out.mock.calls.map((c) => String(c[0])).join("");
  const stderr = () => err.mock.calls.map((c) => String(c[0])).join("");

  beforeEach(() => {
    out = jest.spyOn(process.stdout, "write").mockImplementation(() => true);
    err = jest.spyOn(process.stderr, "write").mockImplementation(() => true);
    process.exitCode = undefined;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.exitCode = undefined;
  });

  describe("parseArgs", () => {
    it("returns no target by default", () => {
      expect(parseArgs([])).toEqual({});
      expect(parseArgs(["install"])).toEqual({});
      expect(parseArgs(["--workspace"])).toEqual({});
      expect(parseArgs(["-w"])).toEqual({});
    });

    it("parses each target flag", () => {
      expect(parseArgs(["--global"])).toEqual({ global: true });
      expect(parseArgs(["-g"])).toEqual({ global: true });
      expect(parseArgs(["--agents"])).toEqual({ agents: true });
      expect(parseArgs(["--github"])).toEqual({ github: true });
      expect(parseArgs(["install", "--antigravity"])).toEqual({
        antigravity: true,
      });
      expect(parseArgs(["--dest", "./skills/x"])).toEqual({
        dest: "./skills/x",
      });
    });

    it("rejects a second target", () => {
      expect(() => parseArgs(["--global", "--github"])).toThrow(
        "Choose one target, not --global and --github",
      );
      expect(() => parseArgs(["--dest", "a", "-g"])).toThrow(
        "Choose one target",
      );
    });

    it("accepts the same flag twice", () => {
      expect(parseArgs(["-g", "-g"])).toEqual({ global: true });
    });

    it("rejects unknown options, including inherited property names", () => {
      expect(() => parseArgs(["--glob"])).toThrow("Unknown option: --glob");
      expect(() => parseArgs(["toString"])).toThrow("Unknown option");
      expect(() => parseArgs(["--github", "install"])).toThrow(
        "Unknown option: install",
      );
    });

    it("rejects --dest without a path or with traversal", () => {
      expect(() => parseArgs(["--dest"])).toThrow("--dest needs a directory");
      expect(() => parseArgs(["--dest", "--global"])).toThrow(
        "--dest needs a directory",
      );
      expect(() => parseArgs(["--dest", "../x"])).toThrow(
        "directory traversal is not allowed",
      );
    });
  });

  it("writes plain lines to stdout", () => {
    writeOut("hello");
    expect(stdout()).toBe("hello\n");
  });

  it("prints help listing every option", () => {
    printHelp();
    for (const flag of [
      "--workspace",
      "--global",
      "--agents",
      "--github",
      "--antigravity",
      "--dest",
      ".claude/skills/wthek-error-handling",
    ]) {
      expect(stdout()).toContain(flag);
    }
  });

  it("prints the install path on success", () => {
    printSuccess("/x/y");
    expect(stdout()).toContain(
      "Installed the wthek-error-handling skill in /x/y",
    );
  });

  describe("runCli", () => {
    it("prints help for --help and -h without installing", () => {
      const install = jest.spyOn(installer, "installSkill");
      runCli(["--help"]);
      runCli(["-h"]);
      expect(install).not.toHaveBeenCalled();
      expect(stdout()).toContain("Usage:");
    });

    it("installs with the parsed options", () => {
      const install = jest
        .spyOn(installer, "installSkill")
        .mockReturnValue("/home/me/.claude/skills/wthek-error-handling");
      runCli(["--global"]);
      expect(install).toHaveBeenCalledWith({ global: true });
      expect(stdout()).toContain(
        "/home/me/.claude/skills/wthek-error-handling",
      );
      expect(process.exitCode).toBeUndefined();
    });

    it("reads process.argv when no arguments are given", () => {
      const argv = process.argv;
      process.argv = ["node", "bin", "--agents"];
      const install = jest
        .spyOn(installer, "installSkill")
        .mockReturnValue("/p");
      runCli();
      process.argv = argv;
      expect(install).toHaveBeenCalledWith({ agents: true });
    });

    it("reports bad arguments on stderr with exit code 1", () => {
      runCli(["--nope"]);
      expect(stderr()).toBe(
        "Installation failed: Unknown option: --nope (see --help)\n",
      );
      expect(stdout()).toBe("");
      expect(process.exitCode).toBe(1);
    });

    it("reports install errors, including non-Error values", () => {
      jest.spyOn(installer, "installSkill").mockImplementation(() => {
        throw "disk full";
      });
      runCli([]);
      expect(stderr()).toBe("Installation failed: disk full\n");
      expect(process.exitCode).toBe(1);
    });
  });
});
