import { connection } from "next/server";
import { auth, loginEnabled } from "@/auth";
import { DemoApp } from "@/components/DemoApp";
import { enter, leave } from "./actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  // As variáveis de ambiente são lidas a cada visita, não no build.
  await connection();
  if (!loginEnabled()) return <DemoApp />;
  const session = await auth();
  const { error } = await searchParams;
  return <DemoApp account={{ login: session?.user?.name ?? null, failed: Boolean(error), enter, leave }} />;
}
