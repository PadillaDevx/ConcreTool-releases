import type { Configuration } from 'electron-builder'

const config: Configuration = {
    appId: 'com.padillasconcrete.concretool',
    productName: 'ConcreTool',
    copyright: `Copyright © ${new Date().getFullYear()} Padilla's Concrete L.L.C.`,
    directories: {
        output: 'dist',
        buildResources: 'resources'
    },
    files: [
        'out/**/*',
        'resources/**/*'
    ],
    artifactName: 'ConcreTool_V${version}_${os}_${arch}.${ext}',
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

    // ── Windows: installer (NSIS) + portable ──
    win: {
        target: [
            { target: 'nsis', arch: ['x64'] },
            { target: 'portable', arch: ['x64'] }
        ],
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
        shortcutName: 'ConcreTool',
        artifactName: 'ConcreTool_V${version}_Setup_win_${arch}.${ext}'
    },
    portable: {
        artifactName: 'ConcreTool_V${version}_Portable_win_${arch}.${ext}'
    },

    // ── Linux ──
    linux: {
        target: [
            { target: 'AppImage', arch: ['x64'] },
            { target: 'deb', arch: ['x64'] }
        ],
        icon: 'resources/icon.png',
        category: 'Office',
        synopsis: 'Professional concrete estimation tool',
        desktop: {
            Name: 'ConcreTool',
            StartupWMClass: 'concretool'
        }
    },

    // ── macOS ──
    mac: {
        target: [
            { target: 'dmg', arch: ['x64', 'arm64'] }
        ],
        icon: 'resources/icon.icns',
        category: 'public.app-category.business',
        notarize: process.env.APPLE_ID
            ? {
                teamId: process.env.APPLE_TEAM_ID || ''
            }
            : false
    },
    dmg: {
        title: 'ConcreTool',
        contents: [
            { x: 130, y: 220 },
            { x: 410, y: 220, type: 'link', path: '/Applications' }
        ]
    },

    // ── Auto-update via public releases repo (no token needed) ──
    publish: {
        provider: 'github',
        owner: 'PadillaDevx',
        repo: 'ConcreTool-releases',
        releaseType: 'release'
    }
}

export default config
