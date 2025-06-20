module.exports = {
    // NOTE: Update this to include the paths to all of your component files.
    content: ['./App.js', './src/**/*.{js,jsx,ts,tsx}'],
    presets: [require('nativewind/preset')],
    safelist: [
        {
            pattern:
                /(bg|border|text|stroke|fill)-(primary|secondary|tertiary|error|success|warning|info|typography|outline|background|indicator)-(0|50|100|200|300|400|500|600|700|800|900|950|white|gray|black|error|warning|muted|success|info|light|dark|primary)/,
        },
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#4f46e5', // 主色
                    light: '#6366f1',
                    dark: '#3730a3',
                },
                secondary: '#f43f5e',
            },
        },
    },
    plugins: [],
    darkMode: 'class',
}
