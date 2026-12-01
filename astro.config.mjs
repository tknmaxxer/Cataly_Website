import react from "@astrojs/react";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://cataly.dev",
  output: "static",
  integrations: [react()],
});
