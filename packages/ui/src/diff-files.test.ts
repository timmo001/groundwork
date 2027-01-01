import { expect, test } from "bun:test";
import { modeChange } from "./diff-files.js";

test("a change of mode is read from a patch with Windows line endings", () => {
  expect(
    modeChange(
      "diff --git a/run.sh b/run.sh\r\nold mode 100644\r\nnew mode 100755\r\n",
    ),
  ).toEqual({ from: "100644", to: "100755" });
});
