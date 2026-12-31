import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";
import { Logo } from "@/components/layout/Logo";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="px-5 py-5 sm:px-6">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center p-4 pb-20">
        <SignIn />
      </main>
    </div>
  );
}
