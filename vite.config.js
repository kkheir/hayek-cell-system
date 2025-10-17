import { defineConfig } from 'vite'

export default defineConfig({
    root: 'renderer',
    base: './', // Use relative paths for assets in production
    server: { port: 5173 },
    build: {
        outDir: '../dist',
        emptyOutDir: true
    }
})