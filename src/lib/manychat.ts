import "server-only";
import { sql, jsonb } from "@/lib/db/client";

/**
 * WhatsApp sending through ManyChat. MOCK MODE when MANYCHAT_API_KEY is
 * unset: the message is only logged, nothing is sent (same pattern as
 * Wayl / Resend). Needs, in ManyChat: a Pro plan with API access, WhatsApp
 * connected, and a flow (its namespace in MANYCHAT_RESTOCK_FLOW_NS) that
 * sends the approved "back in stock" template using the custom fields
 * product_name, product_size and product_link.
 */
const API = "https://api.manychat.com/fb";

export function isManychatMock(): boolean {
  return !process.env.MANYCHAT_API_KEY || !process.env.MANYCHAT_RESTOCK_FLOW_NS;
}

async function call(path: string, body?: unknown, method: "GET" | "POST" = "POST") {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.MANYCHAT_API_KEY}`, "Content-Type": "application/json" },
    body: method === "POST" ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as { status?: string; data?: { id?: string | number }; message?: string; details?: unknown };
  if (!res.ok || json.status === "error") {
    // ManyChat's reason is inside "details"; keep it so a failed send says what is wrong and in which step.
    const why = json.details ? JSON.stringify(json.details).replace(/[{}[\]"]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200) : "";
    throw new Error(`${path.split("?")[0].replace("/subscriber/", "").replace("/sending/", "")}: ${json.message ?? `ManyChat ${res.status}`}${why ? ` (${why})` : ""}`);
  }
  return json;
}

/** Sends the back-in-stock WhatsApp to one number (E.164). True on success. */
export async function sendRestockWhatsApp(input: { phone: string; title: string; size?: string; url: string }): Promise<boolean> {
  if (isManychatMock()) {
    console.log(`[manychat:mock] back in stock → ${input.phone}: ${input.title} ${input.size ?? ""} ${input.url}`);
    return true;
  }
  try {
    let id: string | number | undefined;
    try {
      id = (await call(`/subscriber/findBySystemField?phone=${encodeURIComponent(input.phone)}`, undefined, "GET")).data?.id;
    } catch {
      id = undefined;
    }
    if (!id) {
      id = (
        await call("/subscriber/createSubscriber", {
          whatsapp_phone: input.phone,
          has_opt_in_whatsapp: true,
          consent_phrase: "Asked to be notified when a product is back in stock",
        })
      ).data?.id;
    }
    if (!id) throw new Error("no subscriber id");
    await call("/subscriber/setCustomFields", {
      subscriber_id: id,
      fields: [
        { field_name: "product_name", field_value: input.title },
        { field_name: "product_size", field_value: input.size ?? "" },
        { field_name: "product_link", field_value: input.url },
      ],
    });
    await call("/sending/sendFlow", { subscriber_id: id, flow_ns: process.env.MANYCHAT_RESTOCK_FLOW_NS });
    return true;
  } catch (e) {
    console.error("ManyChat restock send failed:", e instanceof Error ? e.message : e);
    return false;
  }
}

/** True when a bulk message would only be logged (no key, or no broadcast flow set). */
export function isBroadcastMock(): boolean {
  return !process.env.MANYCHAT_API_KEY || !process.env.MANYCHAT_BROADCAST_FLOW_NS;
}

/** Sends one customer the broadcast message: finds or creates them in ManyChat (with WhatsApp opt-in), fills the custom
 * fields customer_name and broadcast_text, then starts the flow whose namespace is MANYCHAT_BROADCAST_FLOW_NS (that flow
 * holds the approved WhatsApp template). Returns an error text on failure. */
/** ManyChat cannot look a WhatsApp contact up by its number, so the contact id is kept here (one small row per number). */
async function savedSubscriber(phone: string): Promise<string | undefined> {
  const r = await sql<{ id: string }[]>`select payload->>'id' as id from records where kind = 'manychat-sub' and payload->>'phone' = ${phone} order by id desc limit 1`.catch(() => []);
  return r[0]?.id || undefined;
}
async function saveSubscriber(phone: string, id: string | number): Promise<void> {
  await sql`insert into records (kind, payload) values ('manychat-sub', ${jsonb({ phone, id: String(id) })})`.catch(() => {});
}

export async function sendBroadcastWhatsApp(input: { phone: string; name: string; text: string; link?: string; subscriberId?: string }, retried = false): Promise<{ ok: boolean; mock: boolean; error?: string }> {
  if (isBroadcastMock()) {
    console.log(`[manychat:mock] broadcast → ${input.phone} (${input.name}): ${input.text}`);
    return { ok: true, mock: true };
  }
  try {
    const found = async (path: string) => {
      try {
        const d = (await call(path, undefined, "GET")).data as unknown;
        const hit = Array.isArray(d) ? d[0] : d;
        return (hit as { id?: string | number } | undefined)?.id;
      } catch { return undefined; }
    };
    // 1) the id we saved the last time, 2) ManyChat's phone lookup, 3) our own wa_number field, 4) a brand-new contact.
    let id: string | number | undefined = input.subscriberId || (await savedSubscriber(input.phone));
    if (!id) id = await found(`/subscriber/findBySystemField?phone=${encodeURIComponent(input.phone)}`);
    if (!id) id = await found(`/subscriber/findByCustomField?field_id=15257340&field_value=${encodeURIComponent(input.phone)}`);
    if (!id) {
      try {
        id = (
          await call("/subscriber/createSubscriber", {
            whatsapp_phone: input.phone,
            first_name: input.name || undefined,
            has_opt_in_whatsapp: true,
            consent_phrase: "Agreed to receive messages from Capitres",
          })
        ).data?.id;
      } catch (e) {
        if (e instanceof Error && /already exists/i.test(e.message)) {
          // The number is already a contact (e.g. made by an earlier send). ManyChat has no lookup by number, but it does
          // find people by name and shows each one's WhatsApp number, so match on both: never a different person.
          for (const nm of [...new Set([input.name, input.name.split(/\s+/)[0]].filter(Boolean))]) {
            try {
              const list = (await call(`/subscriber/findByName?name=${encodeURIComponent(nm)}`, undefined, "GET")).data as unknown as { id?: string | number; whatsapp_phone?: string }[] | undefined;
              const hit = (Array.isArray(list) ? list : []).find((x) => (x.whatsapp_phone ?? "").replace(/\D/g, "") === input.phone.replace(/\D/g, ""));
              if (hit?.id) { id = hit.id; break; }
            } catch { /* try the next name */ }
          }
        }
        if (!id && e instanceof Error && /already exists/i.test(e.message)) throw new Error("This number is already a contact in ManyChat, but I could not match it by name. In ManyChat, open that contact and make its name the same as in the list (or delete the contact), then send again");
        if (!id) throw e;
      }
      if (id) await saveSubscriber(input.phone, id);
    }
    if (!id) throw new Error("Could not add this number to ManyChat");
    await call("/subscriber/setCustomFields", {
      subscriber_id: id,
      fields: [
        { field_name: "customer_name", field_value: input.name || "" },
        { field_name: "wa_number", field_value: input.phone },
        { field_name: "broadcast_text", field_value: input.text },
        // The full link, plus its two parts for a WhatsApp template button with a changing end:
        // preorder_code = the person's code, preorder_path = "en/o?c=<code>" (use it after https://capitres.com/).
        ...(input.link ? [
          { field_name: "preorder_link", field_value: input.link },
          { field_name: "preorder_path", field_value: input.link.replace(/^https?:\/\/[^/]+\//, "") },
          // The approved template's button variable (made in ManyChat as "po90_link"): the part after https://capitres.com/
          { field_name: "po90_link", field_value: input.link.replace(/^https?:\/\/[^/]+\//, "") },
          { field_name: "preorder_code", field_value: input.link.split("c=")[1] ?? "" },
        ] : []),
      ],
    });
    await call("/sending/sendFlow", { subscriber_id: id, flow_ns: process.env.MANYCHAT_BROADCAST_FLOW_NS });
    return { ok: true, mock: false };
  } catch (e) {
    // A contact that was deleted (or switched off) in ManyChat: forget the saved id and start over once.
    if (!retried && e instanceof Error && /does not exist|not active/i.test(e.message)) {
      await sql`delete from records where kind = 'manychat-sub' and payload->>'phone' = ${input.phone}`.catch(() => {});
      return sendBroadcastWhatsApp(input, true);
    }
    console.error("[manychat] broadcast failed", input.phone.slice(0, 7) + "…", e instanceof Error ? e.message : e);
    const msg = e instanceof Error ? e.message : "Send failed";
    const friendly = /not active/i.test(msg) ? "ManyChat says this person is not active (they were deleted there, or they stopped messages). Ask for them to message you first, or add them again in ManyChat" : msg;
    return { ok: false, mock: false, error: friendly.slice(0, 240) };
  }
}
