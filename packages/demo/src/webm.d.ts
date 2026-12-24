/** The demo's video, which the bundler emits as a file and imports as its address. */
declare module "*.webm" {
  const address: string;
  export default address;
}
