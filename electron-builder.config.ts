import type { Configuration } from 'electron-builder'

const config: Configuration = {
    appId: 'com.padillasconcrete.estimator',
    productName: 'Padilla Estimator',
    copyright: `Copyright © ${new Date().getFullYear()} Padilla's Concrete L.L.C.`,
    directories: {
        output: 'dist',
        buildResources: 'resources'
    },
    files: [
        'out/**/*',
        'resources/**/*'
    ],
    asar: true,
    asarUnpack: [
        '**/*.node',
        'node_modules/better-sqlite3/**'
    ],
    extraResources: [
        {
            from: 'resources',
            to: 'resources',
            filter: ['**/*']
        }
    ],
    win: {
        target: ['nsis'],
        icon: 'resources/icon.ico',
        certificateFile: process.env.WINDOWS_CERT_FILE,
        certificatePassword: process.env.WINDOWS_CERT_PASSWORD,
        signingHashAlgorithms: ['sha256']
    },
    nsis: {
        oneClick: false,
        allowToChangeInstallationDirectory: true,
        createDesktopShortcut: true,
        createStartMenuShortcut: true,
        shortcutName: 'Padilla Estimator'
    },
    linux: {
        target: ['AppImage', 'deb'],
        icon: 'resources/icon.png',
        category: 'Office',
        synopsis: 'Concrete estimation tool',
        desktop: {
            Name: 'Padilla Estimator',
            StartupWMClass: 'padilla-estimator'
        }
    },
    mac: {
        target: ['dmg'],
        icon: 'resources/icon.icns',
        category: 'public.app-category.business',
        notarize: process.env.APPLE_ID
            ? {
                teamId: process.env.APPLE_TEAM_ID || ''
            }
            : false
    },
    dmg: {
        title: 'Padilla Estimator',
        contents: [
            { x: 130, y: 220 },
            { x: 410, y: 220, type: 'link', path: '/Applications' }
        ]
    },
    publish: {
        provider: 'github',
        owner: 'PadillaDevx',
        repo: 'ConcreTool-app',
        token: process.env.GH_TOKEN
    }
}

export default config
