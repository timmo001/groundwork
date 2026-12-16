/**
 * Property tests for `DirtyState`: whatever a form does, setting fields,
 * putting one back as saved, saving or discarding, it's dirty exactly while
 * any field differs from what was last saved, the page counts it as unsaved
 * changes then, and its listeners hear each change of state once. Bun has no
 * DOM, so a bare `window` and `HTMLElement` stand in before it's imported.
 *
 * @module
 */
/// <reference types="bun" />
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";

if (!("window" in globalThis))
  Reflect.set(globalThis, "window", new EventTarget());

if (!("HTMLElement" in globalThis))
  Reflect.set(globalThis, "HTMLElement", class {});

if (!("CSSStyleSheet" in globalThis)) {
  Reflect.set(
    globalThis,
    "CSSStyleSheet",
    class {
      replaceSync() {}
    },
  );
}

const { DirtyState, hasUnsavedChanges } = await import("./dirty.js");

interface Form {
  readonly name: number;
  readonly room: number;
  readonly volume: number;
}

const fields = ["name", "room", "volume"] as const;

type Field = (typeof fields)[number];

type Op =
  | { readonly op: "set"; readonly field: Field; readonly value: number }
  | { readonly op: "revert"; readonly field: Field }
  | { readonly op: "save" }
  | { readonly op: "discard" };

const field = gen.constantFrom(...fields);

const ops = gen.array(
  gen.oneOf(
    gen
      .tuple(field, gen.int({ min: 0, max: 2 }))
      .map(([name, value]): Op => ({ op: "set", field: name, value })),
    field.map((name): Op => ({ op: "revert", field: name })),
    gen.constantFrom<Op>({ op: "save" }, { op: "discard" }),
  ),
  { maxLength: 12 },
);

propTest(
  "a DirtyState is dirty iff any field differs from the saved form",
  property(ops, (steps) => {
    let saved = { name: 0, room: 0, volume: 0 } satisfies Form;
    let form = { ...saved } satisfies Form;
    const heard: boolean[] = [];

    const state = new DirtyState<Form>({
      discard: () => {
        form = { ...saved };
      },
    });

    state.subscribe((dirty) => heard.push(dirty));
    state.start(form);

    let was = false;

    try {
      for (const step of steps) {
        if (step.op === "set") {
          form = { ...form, [step.field]: step.value };
          state.update(form);
        } else if (step.op === "revert") {
          form = { ...form, [step.field]: saved[step.field] };
          state.update(form);
        } else if (step.op === "save") {
          saved = { ...form };
          state.markClean();
        } else state.discardChanges();

        const differs = fields.some((name) => saved[name] !== form[name]);

        expect(state.dirty, `dirty after ${step.op}`).toBe(differs);
        expect(hasUnsavedChanges(), "page unsaved").toBe(differs);

        if (differs !== was) {
          expect(heard.at(-1), "listener heard").toBe(differs);
          was = differs;
        }
      }

      // Once per change of state: alternating, starting dirty
      expect(
        heard.every((dirty, index) => dirty === (index % 2 === 0)),
        "listener alternates",
      ).toBe(true);
    } finally {
      state.dispose();
    }
  }),
);
