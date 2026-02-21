module.exports = {
    root: true,
    env: {
        browser: true,
        es2021: true,
        node: true
    },
    extends: [
        'eslint:recommended'
    ],
    plugins: [],
    parser: '@typescript-eslint/parser',
    parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true }
    },
    rules: {
        'no-unused-vars': 'off',
        'no-undef': 'off',
        'no-console': ['warn', { allow: ['warn', 'error'] }]
    },
    ignorePatterns: ['out/**', 'dist/**', 'node_modules/**']
}
