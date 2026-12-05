import { defineConfig } from 'vite-plus'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  base: '/materials-tycoon/',
  plugins: [react(), tailwind()],
  build: {
    license: { fileName: 'third-party-licenses.md' },
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'pixi-renderer', test: /node_modules\/(?:@pixi|pixi\.js)\// },
            { name: 'pixi3d', test: /node_modules\/pixi3d\// },
          ],
        },
      },
    },
  },
  fmt: { semi: false, singleQuote: true },
})
