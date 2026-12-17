import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypeScript from 'eslint-config-next/typescript';

const config = [
  ...nextVitals,
  ...nextTypeScript,
  { ignores: ['.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'refonte/**', 'public/**', '.claude/**', '.impeccable/**'] },
  {
    // Parcours pages navigate with plain <a href>: the slide transition relies on cross-document
    // view transitions (pageswap / pagereveal), which next/link would replace by a client-side navigation.
    files: ['src/app/(parcours)/**', 'src/app/global-not-found.tsx', 'src/parcours/**'],
    rules: { '@next/next/no-html-link-for-pages': 'off' },
  },
  {
    // transition.js must be a parser-blocking <script src> in <head>, as in the prototype.
    files: ['src/app/(parcours)/layout.tsx'],
    rules: { '@next/next/no-sync-scripts': 'off' },
  },
  {
    // Imperative effect modules ported close to verbatim from the prototype (ES5 style, loose typing).
    files: ['src/parcours/**/*.{ts,tsx,js}'],
    rules: {
      'no-var': 'off',
      'prefer-const': 'off',
      'no-empty': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/ban-ts-comment': 'off',
    },
  },
];

export default config;
