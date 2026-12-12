import type { NextAuthConfig } from "next-auth";

// Konfigurasi dasar yang edge-safe (dipakai middleware).
// Provider Credentials (butuh bcrypt + Prisma, Node.js runtime) ada di auth.ts.
export const authConfig = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = (user as any).id;
        token.role = (user as any).role;
        token.username = (user as any).username;
        token.hpsNumber = (user as any).hpsNumber;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session.user as any).username = token.username;
        (session.user as any).hpsNumber = token.hpsNumber;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
