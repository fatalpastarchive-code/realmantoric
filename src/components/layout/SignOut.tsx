"use client";

import { useClerk } from "@clerk/nextjs";

export function SignOut() {
  const { signOut } = useClerk();
  return (
    <button
      type="button"
      onClick={() => signOut({ redirectUrl: "/" })}
      className="p-2 text-sm font-semibold text-foreground/70 hover:text-foreground cursor-pointer"
    >
      Sign out
    </button>
  );
}
