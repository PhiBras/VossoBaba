export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'rgb(var(--c-paper-rgb) / <alpha-value>)',
        surface: 'rgb(var(--c-surface-rgb) / <alpha-value>)',
        paperdim: 'rgb(var(--c-paperdim-rgb) / <alpha-value>)',
        ink: 'rgb(var(--c-ink-rgb) / <alpha-value>)',
        inksoft: 'rgb(var(--c-inksoft-rgb) / <alpha-value>)',
        pitch: 'rgb(var(--c-pitch-rgb) / <alpha-value>)',
        pitchlight: 'rgb(var(--c-pitchlight-rgb) / <alpha-value>)',
        pitchtint: 'rgb(var(--c-pitchtint-rgb) / var(--c-pitchtint-alpha))',
        amber: 'rgb(var(--c-amber-rgb) / <alpha-value>)',
        ambertint: 'rgb(var(--c-ambertint-rgb) / <alpha-value>)',
        rust: 'rgb(var(--c-rust-rgb) / <alpha-value>)',
        rusttint: 'rgb(var(--c-rusttint-rgb) / <alpha-value>)',
        gold: 'rgb(var(--c-gold-rgb) / <alpha-value>)',
        lime: 'rgb(var(--c-lime-rgb) / <alpha-value>)',
        silver: 'rgb(var(--c-silver-rgb) / <alpha-value>)',
        bronze: 'rgb(var(--c-bronze-rgb) / <alpha-value>)',
        line: 'rgb(var(--c-line-rgb) / <alpha-value>)',
        void: 'rgb(var(--c-void-rgb) / <alpha-value>)',
        mist: 'rgb(var(--c-mist-rgb) / <alpha-value>)'
      },
      fontFamily: {
        display: ['Oswald', 'sans-serif'],
        body: ['Inter', 'sans-serif']
      }
    }
  },
  plugins: []
};
