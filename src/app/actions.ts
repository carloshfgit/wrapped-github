"use server";

import { signIn, signOut } from "@/auth";

export async function enter() {
  await signIn("github", { redirectTo: "/retrospectiva" });
}

export async function leave() {
  await signOut({ redirectTo: "/" });
}
