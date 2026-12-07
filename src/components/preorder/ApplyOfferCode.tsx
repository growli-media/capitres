"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/cart/store";

/** On a real private link: puts the link's one-use discount code in the cart, so it is already applied at checkout. */
export default function ApplyOfferCode({ code }: { code: string }) {
  const applyPromo = useCart((s) => s.applyPromo);
  useEffect(() => {
    void applyPromo(code);
  }, [code, applyPromo]);
  return null;
}
