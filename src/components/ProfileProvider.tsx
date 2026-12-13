"use client";

import { createContext, useContext } from "react";
import type { Profile } from "@/lib/types";

const Ctx = createContext<Profile | null>(null);

export function ProfileProvider({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  return <Ctx.Provider value={profile}>{children}</Ctx.Provider>;
}

export function useProfile() {
  const p = useContext(Ctx);
  if (!p) throw new Error("useProfile phải nằm trong ProfileProvider");
  return { ...p, isOwner: p.role === "owner" };
}
