import type { Metadata } from "next";
import { DemoBanner } from "./DemoParts";

export const metadata: Metadata = { title: "Demo" };

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <DemoBanner />
      {children}
    </div>
  );
}
