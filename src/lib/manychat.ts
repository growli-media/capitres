import "server-only";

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
  const json = (await res.json().catch(() => ({}))) as { status?: string; data?: { id?: string | number }; message?: string };
  if (!res.ok || json.status === "error") throw new Error(json.message ?? `ManyChat ${res.status}`);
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
