import { withAuth } from 'next-auth/middleware';

const authMiddleware = withAuth({ pages: { signIn: '/login' } });
export default function proxy(request, event) { return authMiddleware(request, event); }

export const config = { matcher: ['/dashboard/:path*', '/administration/:path*', '/announcements/:path*', '/messages/:path*', '/tasks/:path*', '/projects/:path*', '/attendance/:path*', '/swaps/:path*', '/directory/:path*', '/profile/:path*', '/assets/:path*', '/documents/:path*', '/leave/:path*', '/reports/:path*', '/helpdesk/:path*', '/notifications/:path*'] };
