import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { transform } from 'esbuild';

// Builds src/embed.tsx for the homepage. Output (all in dist-embed/, served
// side by side from /orb/):
//   bhanu-orb.js        — stable entry name the page loads (?v= cache-bust).
//                         A tiny stub that imports the hashed main chunk.
//   embed-[hash].js     — React + ogl + the orb visual + BhanuOrb API.
//   conversation-[hash].js — @elevenlabs/react + LiveKit, fetched only on the
//                         first controls.start() via a relative import().
// Why the stub: the conversation chunk shares React with the main chunk. If
// the shared code lived in bhanu-orb.js itself, the chunk would import
// "./bhanu-orb.js" while the page loaded "bhanu-orb.js?v=N" — two URLs, two
// module instances, two Reacts. Importing a hashed chunk keeps one URL.
// Every chunk-to-chunk import is relative, so it resolves against the
// importing file's own URL (import.meta.url) wherever /orb/ is served.
// Separate from the app build so the playground is untouched.

// Vite skips whitespace minification for ES-format library builds; minify
// each finished chunk with esbuild so the shipped files are fully minified.
function minifyEsChunks(): Plugin {
  return {
    name: 'minify-es-chunks',
    apply: 'build',
    renderChunk: {
      order: 'post',
      async handler(code) {
        const out = await transform(code, { minify: true, format: 'esm', legalComments: 'eof' });
        return { code: out.code, map: null };
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), minifyEsChunks()],
  // React reads process.env.NODE_ENV; in a browser lib bundle that global
  // doesn't exist, so replace it at build time (and use React's prod path).
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    'process.env': '{}',
  },
  build: {
    lib: {
      entry: 'src/embed.tsx',
      formats: ['es'],
      fileName: () => 'bhanu-orb.js',
    },
    outDir: 'dist-embed',
    emptyOutDir: true,
    minify: 'esbuild',
    rollupOptions: {
      output: { chunkFileNames: '[name]-[hash].js' },
    },
  },
});
