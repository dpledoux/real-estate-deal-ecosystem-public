import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

// LIBRARY build of @rede/design-system — the consumable artifact downstream
// apps (the prototype) import. Separate from vite.config.ts, which builds the
// standalone gallery APP. Emits:
//   dist/index.js        ES module — the consumer surface from src/lib.ts
//   dist/index.d.ts      types (vite-plugin-dts resolves the `@/` alias)
//   dist/design-system.css  Tailwind utilities + tokens + fonts (single file)
//
// Peer libraries are externalized (not bundled) — the consumer already has
// React/radix/etc., so the lib stays small and avoids duplicate React.
export default defineConfig({
  // NOTE: types are emitted separately via `tsc` + `tsc-alias` (see the
  // `build:lib` script), not a Vite dts plugin — vite-plugin-dts bundles an
  // older TypeScript incompatible with this project's TS 6 toolchain.
  plugins: [
    tailwindcss(),
    react(),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  build: {
    // lib-dist (NOT dist) — dist is gitignored + used by the gallery app build.
    // lib-dist is ALSO gitignored and is NEVER committed; it is generated:
    //   (a) on `npm install` — via the DS `prepare` lifecycle hook → `build:lib`, and
    //   (b) on prototype dev start — via prototype's `predev` script
    //       (`npm --prefix ../design-system run build:lib`).
    // Every consumer (local, factory worktree, CI) thus resolves the built
    // library from a freshly generated artifact, not a checked-in one.
    outDir: 'lib-dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: resolve(__dirname, './src/lib.ts'),
      formats: ['es'],
      fileName: () => 'index.js',
    },
    rollupOptions: {
      external: [
        'react',
        'react-dom',
        'react/jsx-runtime',
        'radix-ui',
        'lucide-react',
        'class-variance-authority',
        'clsx',
        'tailwind-merge',
        'sonner',
        '@tanstack/react-router',
      ],
    },
  },
});
