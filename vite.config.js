import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Large third-party libraries get their own files so browsers cache them separately from the
// app code, and Recharts is only downloaded by pages that draw charts.
function vendorChunk(id) {
  if (!id.includes('node_modules')) return undefined;
  if (id.includes('/@supabase/')) return 'vendor-supabase';
  if (/node_modules\/(react|react-dom|react-router|react-router-dom|@remix-run|scheduler)\//.test(id)) {
    return 'vendor-react';
  }
  if (/node_modules\/(recharts|d3-[a-z-]+|victory-vendor|internmap|decimal\.js-light|recharts-scale|react-smooth|fast-equals|eventemitter3|tiny-invariant|clsx|lodash)\//.test(id)) {
    return 'vendor-charts';
  }
  return undefined;
}

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: { manualChunks: vendorChunk },
    },
  },
  server: {
    port: 5173,
    open: false,
  },
});
