import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth, loginEnabled } from "@/auth";
import { Retro } from "@/components/Retro";
import { enter } from "../actions";

export const metadata: Metadata = { title: "Sua retrospectiva | Ano em Quadrados", robots: { index: false } };

export default async function Page() {
  await connection();
  const session = loginEnabled() ? await auth() : null;
  if (!session?.user?.name) redirect("/");
  return <Retro login={session.user.name} enter={enter} />;
}
