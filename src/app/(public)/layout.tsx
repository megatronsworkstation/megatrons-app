import { AppHeader } from "@/components/shared/AppHeader";
import { BottomNav } from "@/components/shared/BottomNav";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen bg-bg text-fg pb-20">
      <AppHeader />
      <main className="flex-1">{children}</main>
      <BottomNav />
    </div>
  );
}
