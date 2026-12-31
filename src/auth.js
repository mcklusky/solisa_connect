import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { eq } from 'drizzle-orm';
import { compare } from 'bcryptjs';
import { db } from './db/client';
import { users } from './db/schema';
import { findAccount } from './server/auth/account';
import { clearLoginAttempts, reserveLoginAttempt } from './server/auth/login-limit';
import { getVerifiedClientIp } from './server/integrations/office-network';

export const authOptions = {
  providers: [Credentials({ name: 'Company account', credentials: { email: { label: 'Email', type: 'email' }, password: { label: 'Password', type: 'password' } }, async authorize(credentials, request) {
    if (!db || typeof credentials?.email !== 'string' || typeof credentials?.password !== 'string') return null;
    const email = credentials.email.toLowerCase().trim();
    if (email.length > 254) return null;
    const ip = getVerifiedClientIp({ headers: new Headers(request.headers) }) || '';
    // Unknown emails are limited too, so the message never reveals which accounts exist.
    if (!(await reserveLoginAttempt(email, ip))) throw new Error('TOO_MANY_ATTEMPTS');
    const account = await findAccount(eq(users.email, email));
    if (!account?.active || !account.passwordHash || !(await compare(credentials.password, account.passwordHash))) return null;
    await clearLoginAttempts(email, ip);
    return { id: account.id, name: account.name, email: account.email };
  } })],
  pages: { signIn: '/login' },
  session: { strategy: 'jwt' },
  callbacks: { async session({ session, token }) { if (session.user) session.user.id = token.sub; return session; } }
};
export default NextAuth(authOptions);
