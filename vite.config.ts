import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5178, watch: { ignored: ['**/output/**'] } },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/jszip')) return 'zip'
          if (id.includes('node_modules/konva') || id.includes('node_modules/react-konva'))
            return 'canvas'
          if (id.includes('node_modules/react-dom')) return 'react'
        },
      },
    },
  },
})
