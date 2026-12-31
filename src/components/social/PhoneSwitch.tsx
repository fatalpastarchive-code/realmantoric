"use client";

import { useEffect, useState } from "react";
import { addDevice, notificationKey, removeDevice } from "@/actions/club";

type State = "loading" | "unsupported" | "blocked" | "off" | "on" | "busy";

const bytes = (key: string) =>
  Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((key.length + 3) % 4)), (c) => c.charCodeAt(0));

/** Turns notifications on or off for the device it is shown on. */
export function PhoneSwitch() {
  const [state, setState] = useState<State>("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let gone = false;
    const look = async (): Promise<State> => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
      if (Notification.permission === "denied") return "blocked";
      const worker = await navigator.serviceWorker.register("/sw.js");
      return (await worker.pushManager.getSubscription()) ? "on" : "off";
    };
    look()
      .catch((): State => "unsupported")
      .then((s) => !gone && setState(s));
    return () => {
      gone = true;
    };
  }, []);

  const turnOn = async () => {
    setState("busy");
    setError("");
    try {
      // Ask first: browsers only allow the question directly after a press.
      const answer = await Notification.requestPermission();
      if (answer !== "granted") return setState(answer === "denied" ? "blocked" : "off");
      const [worker, key] = await Promise.all([navigator.serviceWorker.ready, notificationKey()]);
      const subscription = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
      const { endpoint, keys } = subscription.toJSON();
      const saved = await addDevice({ endpoint: endpoint ?? "", p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "" });
      if (!saved.ok) {
        await subscription.unsubscribe();
        throw new Error("not saved");
      }
      setState("on");
    } catch {
      setError("That did not work. Try again in a minute.");
      setState("off");
    }
  };

  const turnOff = async () => {
    setState("busy");
    setError("");
    try {
      const subscription = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (subscription) {
        await removeDevice(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setState("off");
    } catch {
      setError("That did not work. Try again in a minute.");
      setState("on");
    }
  };

  if (state === "loading") return null;
  const text = {
    unsupported: "This browser cannot show notifications.",
    blocked: "Notifications are blocked for Mantoric. Allow them in the settings of your phone or browser, then come back.",
    off: "Get a notification here when someone answers you, mentions you or respects your work.",
    on: "On for this device. It says who and what, never what was written.",
    busy: "One moment.",
  }[state];

  return (
    <section aria-label="Notifications" className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl border border-border bg-card px-5 py-4">
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="text-sm font-bold">Notifications on this device</h2>
        <p role="status" className="mt-0.5 text-sm leading-relaxed text-foreground/70">
          {error || text}
        </p>
      </div>
      {(state === "off" || state === "on" || state === "busy") && (
        <button
          type="button"
          disabled={state === "busy"}
          onClick={state === "on" ? turnOff : turnOn}
          className={
            state === "on"
              ? "h-10 rounded-lg border border-border bg-secondary px-4 text-sm font-bold hover:border-white/20 cursor-pointer"
              : "h-10 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-50 cursor-pointer"
          }
        >
          {state === "on" ? "Turn off" : "Turn on"}
        </button>
      )}
    </section>
  );
}
