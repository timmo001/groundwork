/**
 * Registers every element the demos use, once per page, and gives
 * `gw-diagram` Mermaid for the diagram demos.
 *
 * @module
 */
import { setMermaidLoader } from "@timmo001/groundwork-ui";
import "./gw-anatomy.ts";
import "./gw-demo-frame.ts";

setMermaidLoader(() => import("mermaid"));
