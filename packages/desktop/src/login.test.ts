/**
 * Tests for start at login: the autostart entry's Exec line and variable, and
 * the entry being written and removed under `XDG_CONFIG_HOME`, since a wrong
 * Exec or a leftover entry starts the app at every login.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { autostartEntry, hiddenVariable, loginItem } from "./login.ts";

describe("autostartEntry", () => {
  test("runs the launcher with the hidden variable set", () => {
    expect(autostartEntry("Kestrel", "/opt/kestrel/bin/launcher")).toBe(
      [
        "[Desktop Entry]",
        "Type=Application",
        "Name=Kestrel",
        `Exec=env ${hiddenVariable}=1 "/opt/kestrel/bin/launcher"`,
        "Terminal=false",
        "X-GNOME-Autostart-enabled=true",
        "",
      ].join("\n"),
    );
  });

  test("quotes a launcher path with spaces and escapes reserved characters", () => {
    const exec = (launcher: string) =>
      autostartEntry("App", launcher)
        .split("\n")
        .find((line) => line.startsWith("Exec="));

    expect(exec("/home/a b/My App/launcher")).toBe(
      `Exec=env ${hiddenVariable}=1 "/home/a b/My App/launcher"`,
    );
    // Quoted for Exec (\$, \"), then each backslash doubled for the string value
    expect(exec('/opt/$x"y`z\\w/launcher')).toBe(
      `Exec=env ${hiddenVariable}=1 "/opt/\\\\$x\\\\"y\\\\\`z\\\\\\\\w/launcher"`,
    );
  });
});

describe.skipIf(process.platform !== "linux")("loginItem", () => {
  const saved = {
    execPath: process.execPath,
    config: process.env.XDG_CONFIG_HOME,
  };

  let root = "";

  /** A built app's layout: `bin/` beside `Resources/version.json`. */
  const app = async (channel: string) => {
    await mkdir(join(root, "app", "bin"), { recursive: true });
    await mkdir(join(root, "app", "Resources"), { recursive: true });
    await Bun.write(
      join(root, "app", "Resources", "version.json"),
      JSON.stringify({
        identifier: "dev.example.kestrel",
        name: "Kestrel",
        channel,
      }),
    );
    process.execPath = join(root, "app", "bin", "bun");
  };

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "groundwork-login-"));
    process.env.XDG_CONFIG_HOME = join(root, "config");
  });

  afterEach(async () => {
    process.execPath = saved.execPath;

    if (saved.config === undefined) delete process.env.XDG_CONFIG_HOME;
    else process.env.XDG_CONFIG_HOME = saved.config;

    await rm(root, { recursive: true, force: true });
  });

  test("is undefined outside a built app", async () => {
    process.execPath = join(root, "nowhere", "bun");

    expect(await loginItem()).toBeUndefined();
  });

  test("writes the entry under XDG_CONFIG_HOME, and removes it when turned off", async () => {
    await app("stable");
    const item = await loginItem();

    const path = join(
      root,
      "config",
      "autostart",
      "dev.example.kestrel.desktop",
    );

    expect(item).toBeDefined();
    expect(await item?.enabled()).toBe(false);

    await item?.set(true);

    expect(await item?.enabled()).toBe(true);
    expect(await readFile(path, "utf8")).toBe(
      autostartEntry("Kestrel", join(root, "app", "bin", "launcher")),
    );

    await item?.set(false);

    expect(await item?.enabled()).toBe(false);
    expect(await Bun.file(path).exists()).toBe(false);

    // Turning it off again with no entry left is fine
    await item?.set(false);
  });

  test("names a channel build's entry apart from stable's", async () => {
    await app("canary");
    await (await loginItem())?.set(true);

    expect(
      await Bun.file(
        join(root, "config", "autostart", "dev.example.kestrel-canary.desktop"),
      ).exists(),
    ).toBe(true);
    expect(
      await Bun.file(
        join(root, "config", "autostart", "dev.example.kestrel.desktop"),
      ).exists(),
    ).toBe(false);
  });
});
