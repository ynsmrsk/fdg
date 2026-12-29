import { defineConfig, fontProviders } from 'astro/config';
import react from '@astrojs/react';

// Yazı tipi depoda durur (Fontsource, OFL); derleme dışarıdan bir şey indirmez
const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
const font = (file, weight, unicodeRange) => ({ src: [`./src/fonts/${file}.woff2`], weight, style: 'normal', unicodeRange: [unicodeRange] });

export default defineConfig({
  site: 'https://furkandemirgayrimenkul.com',
  trailingSlash: 'always',
  prefetch: false, // sayfaları ui.js alır (warm)
  integrations: [react()],
  build: { inlineStylesheets: 'always' },
  i18n: { locales: ['tr', 'en', 'ar'], defaultLocale: 'tr' },
  fonts: [{
    name: 'Schibsted Grotesk',
    cssVariable: '--font',
    provider: fontProviders.local(),
    // Bekleme yazı tipi site.css'te, her kalınlık için ölçülerek ayarlandı
    fallbacks: ['fdg fallback', 'system-ui', 'sans-serif'],
    optimizedFallbacks: false,
    options: { variants: [
      font('schibsted-grotesk-latin-wght-normal', '400 700', LATIN),
      font('schibsted-grotesk-latin-ext-wght-normal', '400 700', EXT)
    ] }
  }, {
    // Hakkımızda'daki mektup
    name: 'Source Serif 4',
    cssVariable: '--serif',
    provider: fontProviders.local(),
    fallbacks: ['Georgia', 'serif'],
    optimizedFallbacks: false,
    options: { variants: [font('source-serif-4-latin-400-normal', 400, LATIN), font('source-serif-4-latin-ext-400-normal', 400, EXT)] }
  }]
});
