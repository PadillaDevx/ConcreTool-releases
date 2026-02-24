import { session, app } from 'electron'

export function applySecurityPolicy(): void {
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
        const isDev = !app.isPackaged

        // In dev mode, allow Vite's HMR WebSocket and eval for fast refresh
        const csp = isDev
            ? [
                "default-src 'self'",
                "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
                "style-src 'self' 'unsafe-inline'",
                "img-src 'self' data: blob:",
                "font-src 'self' data:",
                "connect-src 'self' ws://localhost:* http://localhost:* ws://127.0.0.1:* http://127.0.0.1:*",
                "object-src 'none'",
                "base-uri 'self'"
            ].join('; ')
            : [
                "default-src 'self'",
                "script-src 'self' 'wasm-unsafe-eval'",
                "style-src 'self' 'unsafe-inline'",
                "img-src 'self' data: blob:",
                "font-src 'self' data:",
                "connect-src 'self' data:",
                "object-src 'none'",
                "base-uri 'self'"
            ].join('; ')

        callback({
            responseHeaders: {
                ...details.responseHeaders,
                'Content-Security-Policy': [csp]
            }
        })
    })
}
