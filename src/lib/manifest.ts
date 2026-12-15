import rawManifest from "../../public/data/manifest.json";

import type { DataManifest } from "./types";

/**
 * The build script writes the manifest next to the JSON word files. Importing
 * it here lets the server render the counts without another network request.
 */
export const dataManifest = rawManifest as DataManifest;
