import { Link } from "react-router-dom";
import { AccountSection } from "@/features/settings/AccountSection";
import { DangerZone } from "@/features/settings/DangerZone";
import { ProfileSection } from "@/features/settings/ProfileSection";

export default function SettingsPage() {
  return (
    <div className="min-h-dvh bg-bg font-sans text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 w-full max-w-2xl items-center justify-between gap-4 px-6">
          <Link to="/editor" className="font-display text-[19px] tracking-tight text-ink">
            noter
          </Link>
          <Link to="/editor" className="font-display text-accent">
            Volver al editor
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl px-6 py-10 sm:py-14">
        <h1 className="font-display text-4xl tracking-tight">Ajustes</h1>
        <div className="mt-12 flex flex-col gap-12">
          <ProfileSection />
          <AccountSection />
          <DangerZone />
        </div>
      </main>
    </div>
  );
}
