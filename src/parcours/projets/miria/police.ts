import localFont from 'next/font/local';

// Source Serif 4 italic 400 (latin), self-hosted: the answer of the expert in the scene 3 stage is set in it.
export const serif = localFont({
  src: './source-serif-4-italic.woff2',
  weight: '400',
  style: 'italic',
  variable: '--font-serif-mi',
  display: 'swap',
  adjustFontFallback: false,
});
