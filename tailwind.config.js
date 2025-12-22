/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'hacker-blue': '#00f0ff',
                'hacker-dark': '#0a0a0a',
                'hacker-green': '#00ff41',
            },
            fontFamily: {
                mono: ['"Fira Code"', 'monospace'],
            },
            animation: {
                'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
            }
        },
    },
    plugins: [],
}
