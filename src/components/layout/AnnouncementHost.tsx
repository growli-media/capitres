import { getAnnouncement } from "@/lib/announcement/store";
import AnnouncementBar from "./AnnouncementBar";

/** Server side: reads the saved bar (cached 30s) and works out where it links. Renders nothing when it is off. */
export default async function AnnouncementHost() {
  const a = await getAnnouncement().catch(() => null);
  if (!a || !a.enabled) return null;
  const v = a.linkValue;
  const href =
    a.linkType === "product" && v ? `/products/${v}` :
    a.linkType === "set" && v ? `/sets/${v}` :
    a.linkType === "url" && v ? v : null;
  return <AnnouncementBar a={a} href={href} />;
}
