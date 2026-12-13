// package.json names the manifest itself, so the analyzer mustn't point it at
// the --check output directory. Tear model tests aren't part of the package.
export default {
  packagejson: false,
  exclude: ["src/**/*.tear.ts"],
};
