import type { Metadata } from "next";
import { Logo } from "@/components/layout/Logo";

export const metadata: Metadata = {
  title: "Get the app",
  description: "Mantoric on your phone, with notifications.",
};

function Steps({ children }: { children: React.ReactNode }) {
  return <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed text-foreground/80 marker:font-bold marker:text-foreground/50">{children}</ol>;
}

const B = ({ children }: { children: React.ReactNode }) => <strong className="font-bold text-foreground">{children}</strong>;

export default function DownloadPage() {
  return (
    <main className="mx-auto max-w-xl px-5 py-10 sm:py-16">
      <Logo />
      <h1 className="heading-xl mt-12">Get the app</h1>
      <p className="mt-4 leading-relaxed text-foreground/80">
        The club on your phone, without a browser around it. It tells you when someone answers you, and it is
        always up to date.
      </p>

      <section aria-labelledby="android" className="mt-10 rounded-xl border border-border bg-card p-5 sm:p-6">
        <h2 id="android" className="text-lg font-black tracking-tight">
          Android
        </h2>
        <a
          href="/mantoric.apk"
          download
          className="mt-4 inline-flex h-12 items-center rounded-lg bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/85"
        >
          Download for Android
        </a>
        <p className="mt-3 text-sm text-foreground/60">Version 1.0, under 1 MB. Android 6 or newer, with Chrome.</p>
        <Steps>
          <li>Open the file when the download is done.</li>
          <li>
            Your phone will say that it does not come from the Play Store. That is true: it comes from this page. Allow it
            and press <B>Install</B>.
          </li>
          <li>
            Sign in, press the bell at the top and then <B>Turn on</B>.
          </li>
        </Steps>
        <h3 className="mt-6 font-bold">If your phone refuses the file</h3>
        <p className="mt-1 leading-relaxed text-foreground/80">
          Open this site in Chrome, press the three dots and choose <B>Add to Home screen</B>, then <B>Install</B>. You get
          the same club and the same notifications.
        </p>
      </section>

      <section aria-labelledby="iphone" className="mt-6 rounded-xl border border-border bg-card p-5 sm:p-6">
        <h2 id="iphone" className="text-lg font-black tracking-tight">
          iPhone
        </h2>
        <p className="mt-1 leading-relaxed text-foreground/80">There is nothing to download. Safari does it.</p>
        <Steps>
          <li>Open this site in Safari.</li>
          <li>
            Press the share button and choose <B>Add to Home Screen</B>.
          </li>
          <li>
            Open Mantoric from your home screen, sign in, press the bell at the top and then <B>Turn on</B>.
          </li>
        </Steps>
        <p className="mt-3 text-sm text-foreground/60">Notifications need iOS 16.4 or newer.</p>
      </section>

      <p className="mt-6 text-sm leading-relaxed text-foreground/60">
        Only take the app from this page. If someone sends you the file, do not install it.
      </p>
    </main>
  );
}
