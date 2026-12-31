import "server-only";
import { eq } from "drizzle-orm";
import { generateVAPIDKeys, sendNotification } from "web-push";
import { db } from "@/db";
import { devices, siteKeys } from "@/db/schema";

const SITE = "https://github.com/fatalpastarchive-code/realmantoric";

/** Notifications are only ever sent to the companies that run phones and browsers, never to an address someone made up. */
const HOSTS = [
  /^fcm\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^([a-z0-9-]+\.)*push\.apple\.com$/,
  /^([a-z0-9-]+\.)*notify\.windows\.com$/,
];

export function isPushAddress(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && url.port === "" && !url.username && HOSTS.some((h) => h.test(url.hostname));
  } catch {
    return false;
  }
}

/** The site's own key pair. Made once, kept in the database, so there is nothing to set up. */
async function keys() {
  const find = () => db.select().from(siteKeys).where(eq(siteKeys.id, "push")).get();
  const known = await find();
  if (known) return known;
  const made = generateVAPIDKeys();
  await db.insert(siteKeys).values({ id: "push", ...made }).onConflictDoNothing();
  return (await find())!;
}

export async function pushPublicKey() {
  return (await keys()).publicKey;
}

export type PushMessage = { title: string; url: string; tag: string };

/** Sends to every device the member has. Devices that no longer exist are forgotten. */
export async function pushTo(memberId: number, message: PushMessage) {
  try {
    const targets = await db.select().from(devices).where(eq(devices.memberId, memberId));
    if (targets.length === 0) return;
    const { publicKey, privateKey } = await keys();
    await Promise.all(
      targets.map(async (d) => {
        try {
          await sendNotification(
            { endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
            JSON.stringify(message),
            { vapidDetails: { subject: SITE, publicKey, privateKey }, TTL: 60 * 60 * 24, timeout: 5000 },
          );
        } catch (error) {
          const status = (error as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) await db.delete(devices).where(eq(devices.endpoint, d.endpoint));
          else console.error("A notification was not delivered:", status ?? error);
        }
      }),
    );
  } catch (error) {
    // The notice is already on the site. Failing to ring a phone must not undo what the member just did.
    console.error("Notifications are not working:", error);
  }
}
