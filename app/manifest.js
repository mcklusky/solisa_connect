export default function manifest() {
  return {
    name: 'Solis Connect', short_name: 'Solis', description: 'The staff workplace for Solis Hospital', start_url: '/dashboard', display: 'standalone', background_color: '#f0f5f9', theme_color: '#083248',
    icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    shortcuts: [{ name: 'Check in or out', url: '/attendance' }, { name: 'Messages', url: '/messages' }, { name: 'Tasks', url: '/tasks' }]
  };
}
