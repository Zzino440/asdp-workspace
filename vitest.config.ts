import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Test dei moduli in src/lib: "@/" come in tsconfig; "server-only" (lo fornisce Next, non è una
// dipendenza) diventa il modulo vuoto di Next, così si testano anche i moduli solo server.
export default defineConfig({
  resolve: {
    alias: {
      "@/": fileURLToPath(new URL("./src/", import.meta.url)),
      "server-only": fileURLToPath(new URL("./node_modules/next/dist/compiled/server-only/empty.js", import.meta.url)),
    },
  },
});
