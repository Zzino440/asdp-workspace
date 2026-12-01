import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

// Test dei moduli in src/lib: "@/" come in tsconfig; "server-only" (lo fornisce Next, non è una
// dipendenza) diventa il modulo vuoto di Next, così si testano anche i moduli solo server.
// .claude/worktrees: copie del repo di altre sessioni di Claude Code, con i loro test.
export default defineConfig({
  test: { exclude: [...configDefaults.exclude, ".claude/**"] },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./node_modules/next/dist/compiled/server-only/empty.js", import.meta.url)),
    },
  },
});
