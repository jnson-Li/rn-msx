module.exports = {
    // NOTE: Update this to include the paths to all of your component files.
    content: ['./App.js', './src/**/*.{js,jsx,ts,tsx}'],
    presets: [require('nativewind/preset')],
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
