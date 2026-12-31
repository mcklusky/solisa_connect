import { Atkinson_Hyperlegible_Next } from 'next/font/google';
import ServiceWorkerRegistration from '../src/components/service-worker-registration';
import ConnectionStatus from '../src/components/connection-status';
import { Toaster } from '../src/components/toast';
import './globals.css';

// Drawn for legibility: 0/O and 1/l/I stay distinct in staff numbers, asset tags and temporary passwords.
// latin-ext carries the Ɛ, Ɔ and Ŋ used in Ghanaian names.
const font = Atkinson_Hyperlegible_Next({ subsets: ['latin', 'latin-ext'], variable: '--font-solis', adjustFontFallback: false });

export const metadata = { description: 'The staff workplace for Solis Hospital', applicationName: 'Solis Connect', icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-icon.png' } };
export const viewport = { themeColor: '#083248', viewportFit: 'cover' };

// Runs before the first paint so a saved theme or narrow sidebar never flashes.
const preferences = `try{var d=document.documentElement,t=localStorage.getItem('solis-theme');d.dataset.theme=t==='dark'||t==='light'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';if(localStorage.getItem('solis-rail')==='narrow')d.dataset.rail='narrow'}catch(e){}`;

export default function RootLayout({ children }) {
  return <html lang="en-GB" className={font.variable} suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: preferences }} /></head>
    <body><ServiceWorkerRegistration /><ConnectionStatus />{children}<Toaster /></body>
  </html>;
}
