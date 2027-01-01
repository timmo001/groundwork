import recommended from "@timmo001/oxlint-rules/configs/recommended-effect";

export default {
  extends: [recommended],
  options: {
    typeAware: true,
    typeCheck: true,
    maxWarnings: 0,
  },
  // The example is a page to record, as an app would write it.
  ignorePatterns: ["generated/**", "examples/**"],
};
