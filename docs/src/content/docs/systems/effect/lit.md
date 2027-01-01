---
title: Lit
description: Read Effect atoms in Lit components, keep filters in the URL and save view preferences across reloads.
search:
  keywords:
    - lit-effect
    - AtomController
    - registryContext
    - makeRouter
    - currentLocation
    - updateSearch
    - beforeLeave
    - hash router
    - hash addresses
    - scrollToSection
    - "@storage"
    - getStorage
    - sessionStorage
---

Add `lit-effect` through [Sync](/workflow/sync) to read app state and the current URL as [Effect](/systems/effect) atoms from [Lit components](/components/lit). Use `@storage` for [view preferences](/design/interfaces/content#view-state) that should survive a reload.

## AtomController

Give `AtomController` a function that selects an atom from `effect/reactivity`. Here the selection depends on the component's `query` property:

```ts
import { AtomController } from "./atom-controller.js";

class GwIssues extends LitElement {
  readonly #issues = new AtomController(this, () => issuesAtom(this.query));

  override render() {
    return renderList(this.#issues.value);
  }
}
```

The controller runs the selector before each render. It keeps the selected atom mounted while the component is connected and redraws the component when the atom changes.

## Registry context

The controller uses the registry supplied through `registryContext` above the component, falling back to `defaultRegistry`. Use `ContextProvider` from `@lit/context` to give a test or part of an app its own registry.

## Router

Define [Schema codecs](/systems/effect/schema) for path and search parameters. `href` builds links from typed values, and the router decodes URLs back to those values. This example assumes the app is served at `/`.

```ts
const router = makeRouter(
  {
    home: route("/", NoParams, NoSearch),
    issue: route("/issues/:id", Schema.Struct({ id: Schema.String }), IssueSearch),
  },
  { basePath: import.meta.env.BASE_URL },
);

router.href("issue", { params: { id: "42" }, search: { q: "fan" } });
// "/issues/42?q=fan"
```

The `currentLocation` atom follows in-app links without reloading. Back and Forward update the atom and restore scroll positions. Use `updateSearch` to change a filter or sort order while keeping the other search parameters.

| URL | Result |
| --- | --- |
| A search parameter fails to decode | The router drops the invalid parameter and keeps the page. Make search keys optional. |
| The path doesn't decode or falls outside `basePath`, such as `/apples` when the app lives at `/app` | The router returns `notFound`. |
| A path parameter is `.` or `..` | The browser treats it as a path segment to resolve. Use a different representation so the value survives the round trip. |

### `#` addresses [#hash-addresses]

A static site has no file for `/settings`, so a refresh there fails. Set `hash` to keep the app's page after the `#`, such as for an [app demo](/workflow/app-demos). Leave it off when the server answers every path with the app.

```ts
const router = makeRouter(routes, { hash: true });

router.href("issue", { params: { id: "42" }, search: { q: "fan" } });
// "#/issues/42?q=fan"

router.href("issue", { params: { id: "42" }, hash: "comments" });
// "#/issues/42#comments"
```

The page's own path and query stay as they are, and `basePath` isn't used. Build links with `href`, and give `navigate` what it returns. A link to `#comments` goes to that section of the page showing. `redirect` can return a path such as `/settings`.

`section()` returns the current section without its `#`, or `""`, with or without `hash`. Use it instead of `location.hash`, then pass the element to `scrollToSection`.

A page with a `<base>` element isn't supported with `hash`.

### Unsaved changes

Set `beforeLeave` to call [`confirmLeave`](/components/helpers#forms) from Groundwork UI when a form has unsaved changes. The router checks it before a link, `navigate`, Back or Forward changes the path. Returning `false` or a promise that resolves to `false` keeps the current page. Changing only the search never waits.

The browser can't cancel Back or Forward. The router restores the current page while it asks, then continues only if the person agrees to leave.

## Storage

Use `@storage` on an `accessor` with standard decorators rather than TypeScript's experimental decorators.[^storage] It defaults to `localStorage`. Choose `sessionStorage` for a preference that belongs to the current tab.

```ts
import { Schema } from "effect";
import { storage } from "./storage.js";

class GwIssues extends LitElement {
  @storage({
    key: "issues:view",
    storage: "sessionStorage",
    schema: Schema.Literals(["list", "board"]),
  })
  accessor view: "list" | "board" = "list";
}
```

The property starts with the saved value or its initializer if no valid value exists. The schema checks every read, so invalid edits and stale values are ignored. Setting the property saves JSON and redraws the component without `@state`. If storage is blocked, the value lasts until the page closes.

By default, a connected component also redraws when another component or `getStorage` changes the same key. With `localStorage`, that includes changes from other tabs. Outside a decorated property, use `getStorage("sessionStorage").get(key, schema)` and `.set(key, schema, value)` to share the example's store.

## References

- [Lit: Decorators](https://lit.dev/docs/components/decorators/)
- [MDN: Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)

[^storage]: `@storage` and `getStorage` are adapted from the Home Assistant frontend's [storage decorator](https://github.com/home-assistant/frontend/blob/dev/src/common/decorators/storage.ts), Apache-2.0.
