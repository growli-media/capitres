import type { OfferDesign } from "./types";

/** A miniature of each look, drawn with the chosen product's photo, so the picker shows what you will get. */
export default function LookThumb({ design, image, big = false }: { design: OfferDesign; image: string | null; big?: boolean }) {
  const ph = image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image} alt="" className="h-full w-full object-cover object-top" />
  ) : (
    <div className="h-full w-full bg-gradient-to-br from-[#5A7387] to-[#1B3445]" />
  );
  const line = (w: string, c: string, h = "h-[3px]") => <span className={`block ${h} rounded-full ${w} ${c}`} />;
  const box = `relative w-full overflow-hidden rounded-xl ${big ? "aspect-[16/7]" : "aspect-[16/10]"}`;

  switch (design) {
    case "classic":
      return (
        <div className={`${box} bg-[#f4f3ef] ring-1 ring-black/10`}>
          <div className="absolute inset-y-0 start-0 w-[42%]">{ph}</div>
          <div className="absolute inset-y-0 end-0 flex w-[58%] flex-col justify-center gap-1.5 p-[7%]">
            {line("w-1/3", "bg-[#0a0a0a]/30")}{line("w-4/5", "bg-[#0a0a0a]", "h-[5px]")}
            <div className="mt-1 flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-3 w-3 border ${i === 1 ? "border-black bg-black" : "border-black/30"}`} />)}</div>
            <span className="mt-1 block h-3.5 w-full bg-[#0a0a0a]" />
          </div>
        </div>
      );
    case "noir":
      return (
        <div className={`${box} bg-[#0a0a0a]`}>
          <div className="absolute inset-x-0 top-0 h-[62%] opacity-90">{ph}</div>
          <div className="absolute inset-x-0 top-0 h-[62%] bg-gradient-to-t from-[#0a0a0a] to-transparent" />
          <div className="absolute inset-x-[8%] bottom-[10%] space-y-1.5">{line("w-3/4", "bg-white", "h-[5px]")}{line("w-1/2", "bg-white/45")}</div>
        </div>
      );
    case "atelier":
      return (
        <div className={`${box} bg-[#ece6dc]`}>
          <div className="absolute start-[10%] top-[14%] bottom-0 w-[34%] overflow-hidden rounded-t-full">{ph}</div>
          <div className="absolute end-[8%] top-0 bottom-0 flex w-[42%] flex-col justify-center gap-1.5">{line("w-1/2", "bg-[#1b1713]/30")}{line("w-full", "bg-[#1b1713]", "h-[5px]")}<span className="mt-1 block h-3 w-full rounded-full bg-[#1b1713]" /></div>
        </div>
      );
    case "matchday":
      return (
        <div className={`${box} bg-[#0B1620]`}>
          <div className="absolute inset-y-[12%] start-[22%] end-[22%] rounded-md bg-[#f2efe8] p-[5%]">
            <div className="h-[55%] overflow-hidden rounded-sm">{ph}</div>
            <div className="mt-[6%] flex items-end justify-between">{line("w-1/3", "bg-[#12202b]", "h-[4px]")}<span className="flex h-3 items-end gap-px">{[3, 5, 2, 5, 3, 4, 2].map((h, i) => <span key={i} className="w-[2px] bg-[#12202b]" style={{ height: h * 2 }} />)}</span></div>
          </div>
          <span className="absolute start-[19%] top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#0B1620]" />
          <span className="absolute end-[19%] top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#0B1620]" />
        </div>
      );
    case "stadium":
      return (
        <div className={`${box} bg-[#050c13]`}>
          <div className="absolute inset-0 scale-125 opacity-40 blur-md">{ph}</div>
          <div className="absolute inset-x-[26%] inset-y-[10%] overflow-hidden rounded-lg border border-white/25 bg-[#0B1620]/70 backdrop-blur">
            <div className="h-[48%]">{ph}</div>
            <div className="space-y-1 p-[7%]">{line("w-3/5", "bg-white", "h-[4px]")}{line("w-full", "bg-white/25")}<span className="mt-1 block h-2.5 w-full rounded bg-[#8FC7EF]" /></div>
          </div>
        </div>
      );
    case "poster":
      return (
        <div className={`${box} bg-[#8FC7EF]`}>
          <span className="absolute inset-x-0 top-[6%] text-center text-4xl leading-none font-black text-[#0B1620]/10">ALI</span>
          <div className="absolute start-[14%] top-[14%] w-[30%] -rotate-3 bg-white p-[2.5%] pb-[8%] shadow-lg"><div className="aspect-[4/5] overflow-hidden">{ph}</div></div>
          <div className="absolute end-[10%] top-[14%] bottom-[14%] w-[34%] rounded-lg bg-white p-[3%]"><div className="space-y-1.5 pt-1">{line("w-full", "bg-[#0B1620]/15")}{line("w-2/3", "bg-[#0B1620]/15")}<span className="mt-2 block h-3 w-full rounded-full bg-[#0B1620]" /></div></div>
        </div>
      );
    case "pitch":
      return (
        <div className={`${box} bg-[#0b3d2a]`}>
          <svg aria-hidden="true" className="absolute inset-0 h-full w-full opacity-25" viewBox="0 0 160 100" preserveAspectRatio="none" fill="none" stroke="#fff" strokeWidth="1">
            <rect x="4" y="4" width="152" height="92" /><line x1="80" y1="4" x2="80" y2="96" /><circle cx="80" cy="50" r="16" />
          </svg>
          <div className="absolute start-[12%] top-[12%] bottom-[12%] w-[30%] border border-white/70">{ph}</div>
          <div className="absolute end-[10%] top-[12%] bottom-[12%] w-[38%] border border-white/30 p-[3%]"><div className="space-y-1.5 pt-1">{line("w-full", "bg-white/70")}{line("w-1/2", "bg-white/30")}<span className="mt-2 block h-3 w-full bg-[#f4f3ef]" /></div></div>
        </div>
      );
    case "gazette":
      return (
        <div className={`${box} bg-[#efe9db]`}>
          <div className="absolute inset-x-[6%] top-[8%] border-y-[3px] border-double border-[#1a1a1a] py-0.5">{line("mx-auto w-1/4", "bg-[#1a1a1a]", "h-[4px]")}</div>
          <div className="absolute inset-x-[6%] top-[30%]">{line("w-4/5", "bg-[#1a1a1a]", "h-[7px]")}</div>
          <div className="absolute inset-x-[6%] top-[48%] bottom-[8%] grid grid-cols-2 gap-[6%] border-t-2 border-[#1a1a1a] pt-[3%]">
            <div className="overflow-hidden bg-[#cfc8b6] grayscale contrast-125">{ph}</div>
            <div className="space-y-1.5">{line("w-full", "bg-[#1a1a1a]/40")}{line("w-4/5", "bg-[#1a1a1a]/40")}<span className="mt-1 block h-3 w-full bg-[#1a1a1a]" /></div>
          </div>
        </div>
      );
    case "iraq90":
    case "iraq90swipe":
      return (
        <div className={`${box} bg-[#f3f3f1]`}>
          <span className="absolute inset-x-0 top-[18%] text-center text-[34px] leading-none font-black tracking-tighter text-black/[0.08]" dir="ltr">IRAQ &apos;90</span>
          <div className="absolute start-1/2 bottom-0 top-[10%] aspect-[3/4] -translate-x-1/2 rtl:translate-x-1/2 mix-blend-multiply">{ph}</div>
          <span className="absolute end-[6%] top-[6%] bg-[#b5121b] px-1.5 py-0.5 text-[6px] font-bold text-white">PRIVATE</span>
          <span className="absolute inset-x-[6%] bottom-[6%] h-[10%] bg-[#111]" />
        </div>
      );
    case "vault":
      return (
        <div className={`${box} bg-[#0a0a0a]`}>
          <span className="absolute inset-[7%] border border-[#c8a45c]/60" />
          <div className="absolute start-1/2 top-[14%] bottom-[14%] aspect-[3/4] -translate-x-1/2 rtl:translate-x-1/2 border border-[#c8a45c]/70 p-0.5"><div className="h-full w-full overflow-hidden">{ph}</div></div>
          <span className="absolute start-[14%] top-1/2 text-xl font-extralight text-[#c8a45c]">Nº</span>
          <span className="absolute end-[14%] top-1/2 block h-3 w-[20%] bg-[#c8a45c]" />
        </div>
      );
  }
}
