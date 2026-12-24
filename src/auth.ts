import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";

/** Sem as variáveis de ambiente o site continua no ar, só com a demo. */
export const loginEnabled = () =>
  Boolean(process.env.AUTH_SECRET && process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET);

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    GitHub({
      // Somente leitura do perfil: nada de repositórios privados nem de e-mail.
      authorization: { params: { scope: "read:user" } },
      profile: (profile) => ({ id: String(profile.id), name: profile.login, image: profile.avatar_url }),
    }),
  ],
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 },
  pages: { signIn: "/", error: "/" },
  callbacks: {
    // O token do GitHub fica só no cookie criptografado (httpOnly).
    // Não o copie para a sessão: ela é legível pelo navegador em /api/auth/session.
    jwt({ token, account }) {
      if (account?.access_token) token.accessToken = account.access_token;
      return token;
    },
  },
});
