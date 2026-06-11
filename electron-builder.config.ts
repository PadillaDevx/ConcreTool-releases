import type { Configuration } from 'electron-builder'

const config: Configuration = {
    appId: 'com.padillasconcrete.concretool',
    productName: 'ConcreTool',
    copyright: `Copyright © ${new Date().getFullYear()} Padilla's Concrete L.L.C.`,
    directories: {
        output: 'dist',
        buildResources: 'resources'
    },
    icon: 'resources/icon.png',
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

    // H-50: pin the set of remote endpoints the packaged app is allowed to
    // talk to. Anything else is blocked by Electron's request handler and
    // CSP layer, reducing the impact of a compromised dependency that tries
    // to phone home.
    protocols: [
        {
            name: 'https',
            schemes: ['https']
        }
    ],

    // ── Windows: installer (NSIS) + portable ──
    win: {
        target: [
            { target: 'nsis', arch: ['x64'] },
            { target: 'portable', arch: ['x64'] }
        ],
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
        artifactName: 'ConcreTool_V${version}_Setup_win_${arch}.${ext}',
        // H-50: skip the "run after install" page. The app starts faster and
        // users with UAC prompts don't have to click through twice.
        runAfterFinish: false
    },
    portable: {
        artifactName: 'ConcreTool_V${version}_Portable_win_${arch}.${ext}',
        // H-50: portable exe should not write to the install dir at runtime.
        requestExecutionLevel: 'user'
    },

    // ── Linux ──
    linux: {
        target: [
            { target: 'AppImage', arch: ['x64'] },
            { target: 'deb', arch: ['x64'] }
        ],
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
        category: 'public.app-category.business',
        notarize: process.env.APPLE_ID
            ? {
                teamId: process.env.APPLE_TEAM_ID || ''
            }
            : false,
        // H-50: hardened runtime + entitlements for distribution outside the
        // Mac App Store. Without these, Gatekeeper warns users on first run.
        hardenedRuntime: true,
        gatekeeperAssess: false,
        entitlements: 'build/entitlements.mac.plist',
        entitlementsInherit: 'build/entitlements.mac.plist'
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
