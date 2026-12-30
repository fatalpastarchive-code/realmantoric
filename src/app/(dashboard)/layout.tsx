import { Topbar } from "@/components/layout/Topbar";
import { Snow } from "@/components/winter/Winter";
import { isWinter, listWords, openReports, pendingApplications, unreadCount, wornBy } from "@/lib/queries";
import { requireMember } from "@/lib/viewer";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireMember();
  const [unread, waiting, winter, wears] = await Promise.all([
    unreadCount(viewer.id),
    viewer.isAdmin
      ? Promise.all([pendingApplications(), openReports(), listWords({ approved: false })]).then((all) =>
          all.reduce((n, list) => n + list.length, 0),
        )
      : 0,
    isWinter(),
    wornBy(viewer.id),
  ]);

  return (
    <div className="relative flex min-h-screen flex-col bg-background pb-[72px] md:pb-0">
      {winter && <Snow />}
      <Topbar username={viewer.username} isAdmin={viewer.isAdmin} unread={unread} waiting={waiting} winter={winter} wears={wears} />
      <main className="relative z-10 mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 md:py-8">{children}</main>
    </div>
  );
}
