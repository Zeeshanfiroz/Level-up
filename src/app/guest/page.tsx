import { PublicHeader } from "@/features/account/public-header";
import { ThemePicker } from "@/components/ui/theme-picker";
import { GuestWorkspace } from "@/features/guest/workspace";

export const metadata = { title: "Guest workspace · LevelUp" };

export default function GuestPage() {
  return (
    <main className="mx-auto min-h-dvh max-w-4xl px-4 pb-8 sm:px-10">
      <PublicHeader guest />
      <GuestWorkspace />
      <footer className="mt-8 border-t border-line pt-5">
        <ThemePicker />
      </footer>
    </main>
  );
}
