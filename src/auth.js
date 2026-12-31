import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { eq } from 'drizzle-orm';
import { compare } from 'bcryptjs';
import { db } from './db/client';
import { users } from './db/schema';
import { findAccount } from './server/auth/account';

export const authOptions = {
  providers: [Credentials({ name: 'Company account', credentials: { email: { label: 'Email', type: 'email' }, password: { label: 'Password', type: 'password' } }, async authorize(credentials) {
    if (!db || typeof credentials?.email !== 'string' || typeof credentials?.password !== 'string') return null;
    const account = await findAccount(eq(users.email, credentials.email.toLowerCase().trim()));
    if (!account?.active || !account.passwordHash || !(await compare(credentials.password, account.passwordHash))) return null;
    return { id: account.id, name: account.name, email: account.email };
  } })],
  pages: { signIn: '/login' },
  session: { strategy: 'jwt' },
  callbacks: { async session({ session, token }) { if (session.user) session.user.id = token.sub; return session; } }
};
export default NextAuth(authOptions);
