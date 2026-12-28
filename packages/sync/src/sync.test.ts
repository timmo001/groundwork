/**
 * Tests where `planApp` puts an item an app didn't ask for by name.
 *
 * @module
 */
import { expect, test } from "bun:test";
import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem, Path, Schema } from "effect";

import { Registry } from "./schema.ts";
import { planApp } from "./sync.ts";

const item = (name: string, needs: string[] = []) => ({
  name,
  kind: "android",
  description: name,
  root: `packages/${name}`,
  needs,
  files: [],
});

const registry = Schema.decodeUnknownSync(Registry)({
  items: [item("shell"), item("widgets", ["shell"])],
});

/** Plans an app whose `sync.json` maps `items`. */
const plan = (items: Record<string, string>) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const app = yield* fs.makeTempDirectoryScoped();

    yield* fs.writeFileString(
      path.join(app, "sync.json"),
      JSON.stringify({ items }),
    );

    return yield* planApp(registry, app);
  }).pipe(Effect.scoped, Effect.provide(NodeServices.layer), Effect.runPromise);

test("asks an app to map a needed item that keeps its own layout", async () => {
  await expect(plan({ widgets: "android/widgets" })).rejects.toThrow(
    "shell: needed by widgets",
  );
  expect((await plan({ widgets: "widgets", shell: "shell" })).copies).toEqual(
    [],
  );
});
