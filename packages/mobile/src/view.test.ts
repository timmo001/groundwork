/**
 * Tests how the view answers for a shell older than a request, with a
 * stand-in for the object the shell injects.
 *
 * @module
 */
import { afterEach, expect, test } from "bun:test";

import { connectMobile, type ShellObject } from "./view.ts";

afterEach(() => {
  globalThis.groundworkShell = undefined;
});

test("has no camera in a shell that doesn't know the request", async () => {
  const shell: ShellObject = {
    onmessage: null,
    postMessage: (text) => {
      const { id, name }: { id: number; name: string } = JSON.parse(text);

      const reply =
        name === "info"
          ? { ok: true, value: { dev: false, version: "0.9.1" } }
          : { ok: false, error: `The shell has no request named ${name}` };

      queueMicrotask(() =>
        shell.onmessage?.({
          data: JSON.stringify({ type: "reply", id, ...reply }),
        }),
      );
    },
  };

  globalThis.groundworkShell = shell;

  const mobile = await connectMobile({
    androidTheme: false,
    systemBars: false,
  });

  expect(await mobile.cameraAvailable()).toBe(false);
});

test("releases shared files quietly in a shell older than them", async () => {
  const asked: string[] = [];

  const shell: ShellObject = {
    onmessage: null,
    postMessage: (text) => {
      const { id, name }: { id: number; name: string } = JSON.parse(text);

      asked.push(name);

      // Older than widgets' themes too, which need a page to follow
      const reply =
        name === "info"
          ? { ok: true, value: { dev: false, version: "0.10.0" } }
          : { ok: false, error: `The shell has no request named ${name}` };

      queueMicrotask(() =>
        shell.onmessage?.({
          data: JSON.stringify({ type: "reply", id, ...reply }),
        }),
      );
    },
  };

  globalThis.groundworkShell = shell;

  const mobile = await connectMobile({
    androidTheme: false,
    systemBars: false,
  });

  await mobile.releaseShare([]);
  expect(asked).not.toContain("releaseShare");
  expect(await mobile.releaseShare(["a"])).toBeUndefined();
  expect(asked).toContain("releaseShare");
});
