import { Topbar } from "@/components/layout/Topbar";
import { openReports, pendingApplications, unreadCount } from "@/lib/queries";
import { requireMember } from "@/lib/viewer";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireMember();
  const [unread, waiting] = await Promise.all([
    unreadCount(viewer.id),
    viewer.isAdmin
      ? Promise.all([pendingApplications(), openReports()]).then(([a, r]) => a.length + r.length)
      : 0,
  ]);

  return (
    <div className="relative flex min-h-screen flex-col bg-background pb-[72px] md:pb-0">
      <Topbar username={viewer.username} isAdmin={viewer.isAdmin} unread={unread} waiting={waiting} />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 md:py-8">{children}</main>
    </div>
  );
}
