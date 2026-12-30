import './globals.css';
import ServiceWorkerRegistration from '../src/components/service-worker-registration';
import ConnectionStatus from '../src/components/connection-status';

export const metadata = { title: 'Solis Connect', description: 'Solis Medical Center workplace platform', applicationName: 'Solis Connect', icons: { icon: '/brand/solis-logo.png', apple: '/brand/solis-logo.png' } };

export default function RootLayout({ children }) {
  return <html lang="en"><body><ServiceWorkerRegistration /><ConnectionStatus />{children}</body></html>;
}
