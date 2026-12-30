import { AddWorkForm } from "@/components/shelf/AddWorkForm";
import { asKind } from "@/lib/shelf";
import { requireMember } from "@/lib/viewer";

export default async function AddWorkPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireMember();
  const { kind, title } = await searchParams;
  return (
    <div className="mx-auto max-w-[680px]">
      <h1 className="heading-lg">Add a title</h1>
      <p className="mb-6 mt-1 text-foreground/70">If someone has added it already, you will land on that page.</p>
      <AddWorkForm kind={asKind(String(kind)) ?? "book"} title={typeof title === "string" ? title.slice(0, 150) : ""} />
    </div>
  );
}
