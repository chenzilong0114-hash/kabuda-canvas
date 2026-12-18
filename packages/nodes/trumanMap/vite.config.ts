import { createNodeConfig } from "@toonflow/nodes-scaffold";
import { compressNode } from "./nodeCompression.ts";
import { compactAnimationData } from "./animationDataCompaction.ts";

const config = createNodeConfig({
  name: "trumanMap",
  displayName: "白模预演TrumanMap",
  author: "Kabuda AI",
  github: "https://39.96.211.22",
}, import.meta.url);

export default { ...config, plugins: [compactAnimationData(), compressNode(), ...config.plugins ?? []] };
