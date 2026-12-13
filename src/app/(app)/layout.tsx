import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { ProfileProvider } from "@/components/ProfileProvider";
import { BottomNav } from "@/components/BottomNav";
import type { Profile } from "@/lib/types";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, phone, role, active")
    .eq("id", user.id)
    .single<Profile>();

  if (!profile || !profile.active) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg font-bold">Tài khoản đã bị khoá hoặc chưa được cấp quyền.</p>
        <p className="text-muted">Liên hệ chủ cửa hàng để được mở lại.</p>
        <form action="/auth/signout" method="post">
          <button className="h-12 rounded-xl bg-sky px-6 font-bold text-sky-ink">Đăng xuất</button>
        </form>
      </main>
    );
  }

  return (
    <ProfileProvider profile={profile}>
      <div className="mx-auto min-h-dvh max-w-md bg-bg pb-[calc(72px+env(safe-area-inset-bottom))]">{children}</div>
      <BottomNav />
    </ProfileProvider>
  );
}
