import localFont from 'next/font/local';

// Self-hosted variable fonts (latin subset, fetched once from Google Fonts and committed in ./fonts).
// "Big Shoulders Display" no longer exists in next/font/google (merged into "Big Shoulders"), hence local files.
export const disp = localFont({
  src: './fonts/big-shoulders-display.woff2',
  weight: '700 900',
  variable: '--font-disp',
  display: 'swap',
  adjustFontFallback: false,
});

export const sans = localFont({
  src: './fonts/schibsted-grotesk.woff2',
  weight: '400 700',
  variable: '--font-sans',
  display: 'swap',
  adjustFontFallback: false,
});

export const mono = localFont({
  src: './fonts/martian-mono.woff2',
  weight: '400 600',
  variable: '--font-mono',
  display: 'swap',
  adjustFontFallback: false,
});

export const fontVariables = `${disp.variable} ${sans.variable} ${mono.variable}`;
