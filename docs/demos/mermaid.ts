/**
 * Set the loader before the UI entry point defines gw-diagram. Otherwise
 * it shows the taller source fallback while Mermaid loads.
 */
import { setMermaidLoader } from "@timmo001/groundwork-ui/gw-diagram.ts";

setMermaidLoader(() => import("mermaid"));
