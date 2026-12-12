# @timmo001/groundwork-report

This package moved to
[`@timmo001/groundwork-pages`](https://www.npmjs.com/package/@timmo001/groundwork-pages),
where a report is one kind of page beside mockups, plans and explainers. It
re-exports the pages package, so existing imports keep working while they
move:

```diff
-import { reportPage, section } from "@timmo001/groundwork-report";
-import { reportAssets } from "@timmo001/groundwork-report/assets";
+import { page, section } from "@timmo001/groundwork-pages";
+import { assets } from "@timmo001/groundwork-pages/assets";
```

`reportPage` and `reportAssets` keep their names in the pages package too.
See [Pages](https://groundwork.timmo.dev/presenting/pages).
