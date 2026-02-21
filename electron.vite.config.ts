import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
    main: {
        plugins: [externalizeDepsPlugin()],
        build: {
            rollupOptions: {
                external: ['better-sqlite3']
            }
        },
        resolve: {
            alias: {
                '@main': resolve('src/main')
            }
        }
    },
    preload: {
        plugins: [externalizeDepsPlugin()],
        resolve: {
            alias: {
                '@preload': resolve('src/preload')
            }
        }
    },
    renderer: {
        plugins: [react()],
        resolve: {
            alias: {
                '@': resolve('src/renderer/src'),
                '@renderer': resolve('src/renderer/src')
            }
        },
        css: {
            postcss: './postcss.config.js'
        }
    }
})
