"use client";

import { createPortal } from "react-dom";
import { createContext, memo, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import OrderPanel, { type Skin } from "./OrderPanel";
import type { OfferLang, OfferProduct } from "./types";
import { IRAQ90_SLUG } from "./iraq90-config";

const IMG = "/drop/iraq90";
const RED = "#b5121b";

type Copy = {
  tag: string; first: string; heroSub: string;
  storyTitle: string; storyBody: string; slogan: string; sloganSub: string;
  detailsTitle: string; details: [string, string][];
  price: string; was: string; spots: string; size: string; pieceDetails: string; reserve: string; reserveNote: string;
  close: string; closeUp: string; team: string; teamRows: [string, string][];
  guide: string; guideRows: [string, string[]][]; guideNote: string;
  suggest: string; suggestHeight: string; suggestWeight: string; suggestResult: string; suggestNote: string; delivery: string;
  colours: string; reserveShort: string; ended: string; held: string; of: string; iqd: string; panelTitle: string; closeBtn: string;
};

const SLOGAN_AR = "احنا هيچي، احنا العراق"; // exactly as printed on the label
const C: Record<OfferLang, Copy> = {
  ar: {
    tag: "دعوة خاصة", first: "لأول ٥٠ حجز", heroSub: "الطلب المسبق مفتوح هسه",
    storyTitle: "قصّة واسعة. وشغل على كيف.",
    storyBody: "قمصلة واسعة بقصّة بوكسي وأكتاف نازلة، وياخة واسعة ترتفع لحد 11 سم. القماش تفتا، ينصبغ بعد الخياطة، فكل قطعة تاخذ لونها بدرجة خاصة. ومن جوّه بطانة بومبرغ سودة، ناعمة على الجلد.",
    slogan: "احنا هيچي، احنا العراق", sloganSub: "",
    detailsTitle: "التفاصيل",
    details: [
      ["ألوان الكتف", "ثلاث قطع قماش مقصوصة ومخيّطة، ولا وحدة منها مطبوعة. 13 سم أحمر و11 سم أبيض بزاوية 45°، وبخياط flat-felled مقوّاة. الأحمر مصبوغ من الخيط نفسه، حتى يبقى لونه ثابت غسلة بعد غسلة."],
      ["العلامات", "حرف C و90s مطرّز بغرزة ساتان على الصدر ورا الرگبة."],
      ["الاسم", "IRAQ على الظهر بحروف twill مقصوصة وحدة وحدة، كل حرف مرتفع 1–2 ملم عن القماش، وحافته مطرّزة بغرزة ساتان كثيفة."],
      ["اللمسة الأخيرة", "الأكمام مجمعه بثلاث صفوف مطاط. حبل بقفل أسود بالحافة حتى تضبط الشكل اللي تريده"],
    ],
    price: "سعر الدعوة", was: "بدل", spots: "سعر الدعوة لأول ٥٠ حجز · المتبقي أقل من ٥", size: "القياس", pieceDetails: "تفاصيل القطعة",
    reserve: "احجز قطعتك · قياس", reserveNote: "أصحاب الحجز يستلمون أول دفعة.",
    close: "من قريب", closeUp: "CLOSE-UP", team: "TEAM SHEET",
    teamRows: [
      ["الخارج", "قماش تفتا 100%، 180–210 GSM. مصبوغ بعد الخياطة، والفرق البسيط باللون جزء من القطعة."],
      ["الداخل", "بطانة Bemberg سودة، ناعمة مثل الحرير وباردة باللمس، "],
      ["الإغلاق", "سحّاب أسود مطفي يفتح من جهة واحده، تحت غطاء كامل بكبسات مخفية."],
      ["القصّة", "Oversized وboxy بأكتاف نازلة. قصّة وحدة للبنات والولد."],
    ],
    guide: "SIZE GUIDE (CM)",
    guideRows: [["عرض الصدر", ["60", "64", "68", "72"]], ["الطول", ["66", "68", "70", "72"]], ["الكم", ["82", "83.5", "85", "86.5"]]],
    guideNote: "القصّة واسعة. إذا تحبها مضبوطة، انزل قياس.",
    suggest: "اقترح لي قياسي", suggestHeight: "الطول (سم)", suggestWeight: "الوزن (كغم)", suggestResult: "قياسك المقترح", suggestNote: "اقتراح تقريبي. القصّة واسعة.",
    delivery: "التوصيل نهاية شهر ١٢. وإذا تأخر الاستلام أكثر من ذلك، يمكنك استرجاع مبلغك.",
    colours: "اللون: أسود · أحمر · أبيض", reserveShort: "احجز", ended: "انتهى الوقت. اطلب رابطاً جديداً.", held: "الحجز مفتوح", of: "/", iqd: "د.ع",
    panelTitle: "احجز قطعتك", closeBtn: "إغلاق",
  },
  en: {
    tag: "Private invite", first: "First 50 bookings", heroSub: "Pre-order open now",
    storyTitle: "Cut wide. Built slow.",
    storyBody: "An oversized, boxy jacket with dropped shoulders and a funnel collar that stands up to 11 cm. The shell is taffeta Fabric, dyed after it's sewn, so every piece takes its colour a little differently. Inside, black Bemberg cupro sits gentl on the skin.",
    slogan: "That's how we are. We are Iraq.", sloganSub: "",
    detailsTitle: "Details",
    details: [
      ["The Colour Block", "Three panels, cut and sewn, never printed. 13 cm of red and 11 cm of white, set at 45° and joined with reinforced flat-felled seams. The red is solution-dyed, so it keeps its colour wash after wash."],
      ["The Marks", "A satin-stitch C on the left chest and 90s at the back of the neck."],
      ["The Name", "IRAQ across the back in die-cut twill letters, each one raised 1–2 mm and edged in dense satin stitch."],
      ["The Finish", "Cuffs gathered by three rows of elastic. A black cord lock at the hem to set the shape."],
    ],
    price: "Invite price", was: "was", spots: "Invite price for the first 50 bookings · fewer than 5 left", size: "Size", pieceDetails: "Piece details",
    reserve: "Reserve yours · size", reserveNote: "Reservations get the first batch.",
    close: "Close-up", closeUp: "CLOSE-UP", team: "TEAM SHEET",
    teamRows: [
      ["Shell", "100% taffeta Fabric, 180–210 GSM. Garment-dyed, so a slight tonal variation is part of the piece."],
      ["Inside", "Black Bemberg cupro, silk-like and gentl to the touch."],
      ["Close", "One-way matte black zip under a full storm flap with hidden snaps."],
      ["Cut", "Oversized and boxy with dropped shoulders. One fit, made for men and women."],
    ],
    guide: "SIZE GUIDE (CM)",
    guideRows: [["Chest width", ["60", "64", "68", "72"]], ["Length", ["66", "68", "70", "72"]], ["Sleeve", ["82", "83.5", "85", "86.5"]]],
    guideNote: "The fit is wide. If you like it fitted, go down a size.",
    suggest: "Suggest my size", suggestHeight: "Height (cm)", suggestWeight: "Weight (kg)", suggestResult: "Your suggested size", suggestNote: "A rough guide. The fit is wide.",
    delivery: "Delivery is at the end of December. If it arrives later than that, you can get your money back.",
    colours: "Colours: black · red · white", reserveShort: "Reserve", ended: "Time is up. Ask for a new link.", held: "Open for", of: "/", iqd: "IQD",
    panelTitle: "Reserve yours", closeBtn: "Close",
  },
  ku: {
    tag: "بانگهێشتی تایبەت", first: "بۆ یەکەمین ٥٠ حەجز", heroSub: "پێشوەختە داواکردن ئێستا کراوەیە",
    storyTitle: "فراوان دەبڕدرێت. بە هێمنی دروست دەکرێت.",
    storyBody: "چاکەتێکی فراوان و بۆکسی، شانی داکەوتوو و یەخەیەکی بەرز تا 11 سم. قوماشەکەی تەفتاى و دوای دوورین ڕەنگ دەکرێت، بۆیە هەر پارچەیەک ڕەنگی تایبەتی خۆی هەیە. لە ناوەوە ئاستەری Bemberg ی ڕەش، فێنک لەسەر پێست.",
    slogan: "ئێمە ئاوایین، ئێمە عێراقین", sloganSub: "",
    detailsTitle: "وردەکارییەکان",
    details: [
      ["ڕەنگەکانی شان", "سێ پارچە، بڕاو و دوورراو، هیچیان چاپ نەکراون. 13 سم سوور و 11 سم سپی بە گۆشەی 45°، بە دورمانی بەهێزکراو. سوورەکە لە ڕیشاڵەوە ڕەنگ کراوە، بۆیە دوای هەموو شوشتنێک ڕەنگەکەی دەمێنێتەوە."],
      ["نیشانەکان", "پیتی C بە چنینی ساتان لەسەر سنگ. 90s ی بریقەدار لەسەر قوماشی مات لە پشتی مل. هەمان C لەسەر دەسکی زنجیرەکە."],
      ["ناو", "IRAQ لەسەر پشت بە پیتی twill ی بڕاو. هەر پیتێک 1–2 ملم بەرزترە و لێوارەکانی بە ساتانی چڕ چنراون."],
      ["کۆتا دەستکاری", "سەرقۆڵەکان بە سێ ڕیز لاستیک کۆکراونەتەوە. قوفڵی پەتی ڕەش لە خوارەوە بۆ ڕێکخستنی شێوەکە."],
    ],
    price: "نرخی بانگهێشت", was: "لە جیاتی", spots: "نرخی بانگهێشت بۆ یەکەمین ٥٠ حەجز · کەمتر لە ٥ ماوە", size: "قەبارە", pieceDetails: "وردەکاری پارچەکە",
    reserve: "پارچەکەت حەجز بکە · قەبارە", reserveNote: "خاوەن حەجزەکان یەکەم گروپ وەردەگرن.",
    close: "لە نزیکەوە", closeUp: "CLOSE-UP", team: "TEAM SHEET",
    teamRows: [
      ["دەرەوە", "تەفتای 100%، 180–210 GSM. دوای دوورین ڕەنگ کراوە، جیاوازیی کەمی ڕەنگ بەشێکە لە پارچەکە."],
      ["ناوەوە", "ئاستەری Bemberg ی ڕەش، وەک ئاوریشم نەرم و فێنک، لەگەڵ گیرفانێکی ناوەوە."],
      ["داخستن", "زنجیرەی يك ئاراستەی ڕەشی مات، لە ژێر قەپاغێکی تەواو بە دوگمەی شاراوە."],
      ["بڕین", "فراوان و بۆکسی بە شانی داکەوتوو. یەک قەبارە بۆ پیاو و ئافرەت."],
    ],
    guide: "SIZE GUIDE (CM)",
    guideRows: [["پانی سنگ", ["60", "64", "68", "72"]], ["درێژی", ["66", "68", "70", "72"]], ["قۆڵ", ["82", "83.5", "85", "86.5"]]],
    guideNote: "بڕینەکە فراوانە. ئەگەر ئارەزووی لکاوت هەیە، یەک قەبارە بچووکتر بگرە.",
    suggest: "قەبارەکەم پێشنیار بکە", suggestHeight: "درێژی (سم)", suggestWeight: "کێش (کگم)", suggestResult: "قەبارەی پێشنیارکراو", suggestNote: "پێشنیارێکی نزیکەیییە. بڕینەکە فراوانە.",
    delivery: "گەیاندن لە کۆتایی مانگی ١٢ دەبێت. ئەگەر لەوە درەنگتر گەیشت، دەتوانیت پارەکەت بگەڕێنیتەوە.",
    colours: "ڕەنگ: ڕەش · سوور · سپی", reserveShort: "حەجز", ended: "کات تەواو بوو. لینکێکی نوێ داوا بکە.", held: "کراوەیە بۆ", of: "/", iqd: "د.ع",
    panelTitle: "پارچەکەت حەجز بکە", closeBtn: "داخستن",
  },
};

const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (n: number) => n.toLocaleString("en-US");

const SKIN: Skin = {
  label: "text-black/55",
  rule: "border-black/12",
  chip: (on) => `flex h-10 min-w-12 cursor-pointer items-center justify-center border px-3 text-sm font-bold transition-colors ${on ? "border-black bg-black text-white" : "border-black/25 bg-white hover:border-black"}`,
  step: "flex h-10 w-10 cursor-pointer items-center justify-center border border-black/25 bg-white text-lg transition-colors hover:border-black",
  input: "h-11 w-full border border-black/25 bg-white px-3 text-sm outline-none focus:border-black",
  primary: "flex h-12 w-full cursor-pointer items-center justify-center bg-[#b5121b] text-sm font-bold text-white transition-colors hover:bg-[#8f0e15]",
  ghost: "flex h-10 w-full cursor-pointer items-center justify-center text-xs font-semibold opacity-60 hover:opacity-100",
  panel: "border border-black/12 bg-white",
  note: "bg-[#eceae4]",
  strong: "text-[#b5121b]",
};

/** Uploaded photos (https) are served through the site's image optimiser at a size that fits the screen, so a phone never
 * downloads a full-size original. Photos that ship with the site (/drop/...) are already small and stay as they are. */
const WIDTHS = [640, 828, 1080, 1920];
const optimised = (src: string, w: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;

const phSrc = (src: string, w = 828) => (src.startsWith("https://") ? optimised(src, w) : src);
const phSet = (src: string) => (src.startsWith("https://") ? WIDTHS.map((w) => `${optimised(src, w)} ${w}w`).join(", ") : undefined);

/** Tapping a photo opens the full-screen viewer (provided once at the top of the page). */
const ViewerCtx = createContext<((src: string) => void) | null>(null);

/** Photos are always loaded straight away (a page that slides in must never show an empty frame); only the long grids further
 * down ask for `lazy`. */
const Ph = memo(function Ph({ src, className = "", style, lazy = false, flat = false }: { src: string; className?: string; style?: React.CSSProperties; lazy?: boolean; /** Skip the per-photo blend (the parent blends once). */ flat?: boolean }) {
  const view = useContext(ViewerCtx);
  if (!src) return null;
  const remote = src.startsWith("https://");
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={phSrc(src)} srcSet={phSet(src)} sizes={remote ? "(min-width: 1024px) 45vw, 90vw" : undefined} alt="" loading={lazy ? "lazy" : "eager"} decoding="async" draggable={false} onClick={view ? () => view(src) : undefined} className={`select-none ${view ? "pointer-events-auto cursor-zoom-in" : "pointer-events-none"} ${flat ? "" : "@3xl:mix-blend-multiply"} ${className}`} style={style} />;
});

/** Photos slide slowly from right to left in a loop, and can be swiped (touch), dragged (mouse), scrolled sideways or moved
 * with the arrows. The slow slide pauses while someone is looking and starts again a moment later. Every photo is shown whole. */
const Marquee = memo(function Marquee({ urls, className = "", arrows = false }: { urls: string[]; className?: string; arrows?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const drag = useRef<{ x: number; left: number; on: boolean } | null>(null);
  const moved = useRef(false);
  const touching = useRef(false);
  const many = urls.length > 1;
  let list = urls;
  while (many && list.length < 8) list = list.concat(urls);
  // Three identical copies: we always sit in the middle one, so a fast fling in either direction never runs out of photos.
  const loop = many ? [...list, ...list, ...list] : urls;
  const n = list.length;

  useEffect(() => {
    const el = ref.current;
    if (!el || !many) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const kids = el.firstElementChild?.children;
    if (!kids) return;
    const period = () => (kids[n] ? (kids[n] as HTMLElement).offsetLeft - (kids[0] as HTMLElement).offsetLeft : 0);
    let raf = 0, last = 0, pos = 0, set = -1, ready = false, seen = true;
    const io = new IntersectionObserver(([en]) => { seen = en.isIntersecting; });
    io.observe(el);
    const tick = (t: number) => {
      const dt = last ? Math.min(64, t - last) : 16;
      last = t;
      if (!seen) { raf = requestAnimationFrame(tick); return; }
      const P = period();
      if (P > 0) {
        if (!ready) {
          // wait until the photos have their real width, then start in the middle copy
          if (Array.from(el.querySelectorAll("img")).every((i) => i.complete)) { el.scrollLeft = P; pos = el.scrollLeft; set = pos; ready = true; }
        } else {
          if (Math.abs(el.scrollLeft - set) > 1.5) pos = el.scrollLeft; // someone moved it
          if (!paused.current && !still && !drag.current?.on) { pos += dt * 0.04; el.scrollLeft = pos; set = pos; }
          // Re-centre silently (identical copies) only when no finger is on it
          if (!touching.current && !drag.current) {
            if (el.scrollLeft < P * 0.5) { el.scrollLeft += P; pos = el.scrollLeft; set = pos; }
            else if (el.scrollLeft >= P * 2) { el.scrollLeft -= P; pos = el.scrollLeft; set = pos; }
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { io.disconnect(); cancelAnimationFrame(raf); window.clearTimeout(timer.current); };
  }, [many, n]);

  const hold = (ms = 2800) => {
    paused.current = true;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { paused.current = false; }, ms);
  };
  const nudge = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    hold(4000);
    el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: "smooth" });
  };

  if (!many) return <div className={`flex justify-center ${className}`}>{urls[0] && <Ph src={urls[0]} className="h-full w-auto max-w-full object-contain" />}</div>;
  return (
    <div className={`relative ${className}`}>
      <div
        ref={ref}
        dir="ltr"
        data-hscroll
        className="no-scrollbar h-full touch-pan-x touch-pan-y overflow-x-auto overflow-y-hidden overscroll-x-contain @3xl:mix-blend-multiply"
        onPointerDown={(e) => { hold(); moved.current = false; if (e.pointerType === "mouse") drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft, on: false }; }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          if (!d.on && Math.abs(e.clientX - d.x) > 6) { d.on = true; moved.current = true; e.currentTarget.setPointerCapture(e.pointerId); }
          if (d.on) e.currentTarget.scrollLeft = d.left - (e.clientX - d.x);
        }}
        onPointerUp={() => { drag.current = null; hold(); }}
        onPointerCancel={() => { drag.current = null; hold(); }}
        onClickCapture={(e) => { if (moved.current) { e.stopPropagation(); e.preventDefault(); moved.current = false; } }}
        onWheel={() => hold()}
        onTouchStart={() => { touching.current = true; hold(4000); }}
        onTouchEnd={() => { touching.current = false; hold(); }}
        onTouchCancel={() => { touching.current = false; }}
      >
        <div className="flex h-full w-max gap-4">
          {loop.map((u, i) => <Ph key={i} flat src={u} className="h-full w-auto max-w-none shrink-0 object-contain" />)}
        </div>
      </div>
      {arrows && (
        <div className="pointer-events-none absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between" dir="ltr">
          <button type="button" aria-label="‹" onClick={() => nudge(-1)} className="pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/90 text-lg shadow-md transition-transform hover:scale-105">‹</button>
          <button type="button" aria-label="›" onClick={() => nudge(1)} className="pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/90 text-lg shadow-md transition-transform hover:scale-105">›</button>
        </div>
      )}
    </div>
  );
});

/** Full-screen photo viewer (like an online shop): swipe or use the arrows to move between photos, double-tap, pinch or
 * scroll to zoom, drag to look around when zoomed. Esc or × closes it. */
function ZoomSlide({ src, active, onZoomed }: { src: string; active: boolean; onZoomed: (z: boolean) => void }) {
  const [tf, setTf] = useState({ s: 1, x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; s: number } | null>(null);
  const tap = useRef({ t: 0, x: 0, y: 0 });
  const down = useRef({ x: 0, y: 0 });
  const clamp = useCallback((s: number, x: number, y: number) => {
    const r = box.current?.getBoundingClientRect();
    const mx = r ? ((s - 1) * r.width) / 2 : 0, my = r ? ((s - 1) * r.height) / 2 : 0;
    return { s, x: Math.min(mx, Math.max(-mx, x)), y: Math.min(my, Math.max(-my, y)) };
  }, []);
  const apply = useCallback((n: { s: number; x: number; y: number }) => { setTf(n); onZoomed(n.s > 1.02); }, [onZoomed]);
  if (!active && tf.s !== 1) setTf({ s: 1, x: 0, y: 0 });
  const zoomAt = (cx: number, cy: number, s: number) => {
    const r = box.current!.getBoundingClientRect();
    const px = cx - (r.left + r.width / 2 - tf.x), py = cy - (r.top + r.height / 2 - tf.y);
    const k = s / tf.s;
    apply(s <= 1 ? { s: 1, x: 0, y: 0 } : clamp(s, tf.x - px * (k - 1), tf.y - py * (k - 1)));
  };
  return (
    <div
      ref={box}
      className="relative flex h-full w-full shrink-0 snap-center items-center justify-center overflow-hidden"
      style={{ touchAction: tf.s > 1 ? "none" : "pan-x" }}
      onWheel={(e) => { if (e.ctrlKey || tf.s > 1 || Math.abs(e.deltaY) > Math.abs(e.deltaX)) zoomAt(e.clientX, e.clientY, Math.min(5, Math.max(1, tf.s * (e.deltaY < 0 ? 1.15 : 0.87)))); }}
      onPointerDown={(e) => {
        pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        setBusy(true);
        down.current = { x: e.clientX, y: e.clientY };
        if (pts.current.size === 2) { const [a, b] = [...pts.current.values()]; pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), s: tf.s }; }
      }}
      onPointerMove={(e) => {
        const p = pts.current.get(e.pointerId);
        if (!p) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.current.size === 2 && pinch.current) {
          const [a, b] = [...pts.current.values()];
          const s = Math.min(5, Math.max(1, (pinch.current.s * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.current.d));
          apply(clamp(s, tf.x, tf.y));
        } else if (tf.s > 1 && pts.current.size === 1) apply(clamp(tf.s, tf.x + dx, tf.y + dy));
      }}
      onPointerUp={(e) => {
        pts.current.delete(e.pointerId);
        if (pts.current.size === 0) setBusy(false);
        if (pts.current.size < 2) pinch.current = null;
        const moved = Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y);
        if (moved < 8) {
          const now = Date.now();
          if (now - tap.current.t < 320 && Math.hypot(e.clientX - tap.current.x, e.clientY - tap.current.y) < 30) { zoomAt(e.clientX, e.clientY, tf.s > 1 ? 1 : 2.6); tap.current.t = 0; }
          else tap.current = { t: now, x: e.clientX, y: e.clientY };
        }
      }}
      onPointerCancel={(e) => { pts.current.delete(e.pointerId); pinch.current = null; setBusy(false); }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={phSrc(src, 1080)} srcSet={phSet(src)} sizes="100vw" alt="" draggable={false} decoding="async" className="pointer-events-none max-h-full max-w-full object-contain select-none" style={{ transform: `translate3d(${tf.x}px,${tf.y}px,0) scale(${tf.s})`, transition: busy ? "none" : "transform 220ms cubic-bezier(.2,.7,.2,1)" }} />
    </div>
  );
}

function Viewer({ urls, start, onClose }: { urls: string[]; start: number; onClose: () => void }) {
  const rail = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(start);
  const [zoomed, setZoomed] = useState(false);
  const go = useCallback((n: number) => {
    const el = rail.current;
    if (el) el.scrollTo({ left: Math.min(urls.length - 1, Math.max(0, n)) * el.clientWidth, behavior: "smooth" });
  }, [urls.length]);
  useEffect(() => { const el = rail.current; if (el) el.scrollLeft = start * el.clientWidth; }, [start]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); else if (e.key === "ArrowRight") go(i + 1); else if (e.key === "ArrowLeft") go(i - 1); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [i, go, onClose]);
  useEffect(() => { // neighbours are ready before you get to them
    [i - 1, i + 1].forEach((k) => { const u = urls[k]; if (u) { const im = new Image(); im.src = phSrc(u, 1080); } });
  }, [i, urls]);
  return (
    <div className="po-viewer-in fixed inset-0 z-[500] flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label="Photos" dir="ltr" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-sm tabular-nums opacity-70">{i + 1} / {urls.length}</span>
        <button type="button" aria-label="×" onClick={onClose} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-2xl transition-colors hover:bg-white/20">×</button>
      </div>
      <div className="relative min-h-0 flex-1">
        <div
          ref={rail}
          className={`no-scrollbar flex h-full snap-x snap-mandatory overscroll-contain ${zoomed ? "overflow-x-hidden" : "overflow-x-auto"}`}
          onScroll={(e) => { const el = e.currentTarget; const n = Math.round(el.scrollLeft / Math.max(1, el.clientWidth)); if (n !== i) { setI(n); setZoomed(false); } }}
        >
          {urls.map((u, k) => <ZoomSlide key={u} src={u} active={k === i} onZoomed={setZoomed} />)}
        </div>
        {i > 0 && <button type="button" aria-label="‹" onClick={() => go(i - 1)} className="absolute start-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-2xl backdrop-blur transition-colors hover:bg-white/30 sm:flex">‹</button>}
        {i < urls.length - 1 && <button type="button" aria-label="›" onClick={() => go(i + 1)} className="absolute end-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-2xl backdrop-blur transition-colors hover:bg-white/30 sm:flex">›</button>}
      </div>
      <div className="no-scrollbar flex shrink-0 justify-center gap-2 overflow-x-auto px-4 py-3">
        {urls.map((u, k) => (
          <button key={u} type="button" onClick={() => go(k)} aria-label={String(k + 1)} className={`h-16 w-12 shrink-0 cursor-pointer overflow-hidden rounded bg-white transition-opacity ${k === i ? "opacity-100 ring-2 ring-white" : "opacity-50 hover:opacity-80"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={phSrc(u, 640)} alt="" draggable={false} className="h-full w-full object-contain" />
          </button>
        ))}
      </div>
    </div>
  );
}

const GEN: Record<string, number> = { front: 0, back: 1, model: 2, side: 3, shoulder: 1, chest: 2, iraq: 3, logo: 0, panel: 1, tag: 2, cuffs: 3, hem: 0, collar: 1, zip: 2 };
const SLIDE_MS = 650;
const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

export default function Iraq90({
  lang, product, price, discount, deposit, maxQty, who, code, href, timeLeft, replayKey, swipe = false,
}: {
  lang: OfferLang;
  product: OfferProduct;
  price: number;
  discount: number;
  deposit: number;
  maxQty: number;
  who: string;
  code: string;
  href?: string;
  timeLeft: number;
  replayKey?: number;
  /** Pages swipe up one by one (like the homepage) instead of arrows + auto-advance. */
  swipe?: boolean;
}) {
  const jacket = product.slug === IRAQ90_SLUG;
  const gal = product.images?.length ? product.images : product.image ? [product.image] : [];
  const ph = (n: string) => (jacket ? `${IMG}/${n}.webp` : gal.length ? gal[(GEN[n] ?? 0) % gal.length] : "");
  const base = C[lang];
  const t: Copy = jacket ? base : {
    ...base,
    storyTitle: product.title[lang],
    storyBody: product.description?.[lang] ?? "",
    details: (product.details ?? []).map((d) => ["", d[lang]] as [string, string]).filter((r) => r[1]),
  };
  const ghost = jacket ? "IRAQ '90 — V2" : product.title.en.toUpperCase();
  const rtl = lang !== "en";
  const [slide, setSlide] = useState(0);
  const [open, setOpen] = useState(false);
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [viewAt, setViewAt] = useState<string | null>(null);
  const sizes = product.sizes;
  const [help, setHelp] = useState(false);
  const [hCm, setHCm] = useState("");
  const [wKg, setWKg] = useState("");
  const [size, setSize] = useState<string | null>(sizes.includes("M") ? "M" : (sizes[0] ?? null));
  /** A rough, wide-fit guide from height and weight (oversized cut): weight sets the base size, a tall or short build moves it one step. */
  const suggested = (() => {
    const hh = Number(hCm), ww = Number(wKg);
    if (!(hh >= 120 && hh <= 230 && ww >= 30 && ww <= 250) || sizes.length === 0) return null;
    const scale = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];
    let i = ww < 55 ? 1 : ww < 70 ? 2 : ww < 85 ? 3 : ww < 100 ? 4 : ww < 115 ? 5 : 6;
    if (hh >= 185) i += 1; else if (hh < 165) i -= 1;
    i = Math.min(scale.length - 1, Math.max(0, i));
    const have = sizes.map((x) => scale.indexOf(x.toUpperCase())).filter((n) => n >= 0);
    if (have.length === 0) return null;
    const best = have.reduce((p, c) => (Math.abs(c - i) < Math.abs(p - i) ? c : p), have[0]);
    return sizes.find((x) => scale.indexOf(x.toUpperCase()) === best) ?? null;
  })();
  const over = timeLeft === 0;
  const h = Math.floor(timeLeft / 3600), m = Math.floor((timeLeft % 3600) / 60), s = timeLeft % 60;
  const N = 4;
  const secRef = useRef<HTMLElement>(null);
  const slideRef = useRef(0);
  useEffect(() => { slideRef.current = slide; }, [slide]);

  useEffect(() => {
    if (open || swipe) return;
    const id = setInterval(() => setSlide((i) => (i + 1) % N), 7000);
    return () => clearInterval(id);
  }, [open, slide, swipe]);
  /** Swipe-up mode: wheel, touch and arrow keys move one page at a time while the slides are in view;
   * at the first/last page the gesture falls through to normal scrolling. */
  useEffect(() => {
    if (!swipe || open) return;
    const el = secRef.current;
    if (!el) return;
    let busy = false;
    const lock = () => { busy = true; window.setTimeout(() => { busy = false; }, SLIDE_MS + 250); };
    const scroller = () => {
      for (let n = el.parentElement; n; n = n.parentElement) {
        const o = getComputedStyle(n).overflowY;
        if (o === "auto" || o === "scroll") return n;
      }
      return null;
    };
    const atTop = () => {
      if (el.offsetParent === null) return false; // hidden (mobile layout)
      const sc = scroller();
      const top = sc ? sc.getBoundingClientRect().top : 0;
      const bar = document.querySelector<HTMLElement>("[data-top-timer]");
      return Math.abs(el.getBoundingClientRect().top - top - (bar?.offsetHeight ?? 0)) < 4;
    };
    const can = (d: number) => (d > 0 ? slideRef.current < N - 1 : slideRef.current > 0);
    const step = (d: number) => { lock(); setSlide((i) => Math.min(N - 1, Math.max(0, i + d))); };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (!atTop()) return;
      if (busy) { e.preventDefault(); return; }
      const d = e.deltaY > 0 ? 1 : -1;
      if (!can(d)) return;
      e.preventDefault();
      if (Math.abs(e.deltaY) >= 6) step(d);
    };
    let y0 = 0, x0 = 0, done = false;
    const onStart = (e: TouchEvent) => { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; done = false; };
    const onMove = (e: TouchEvent) => {
      if (!atTop()) return;
      const dy = y0 - e.touches[0].clientY;
      if (Math.abs(dy) < Math.abs(x0 - e.touches[0].clientX)) return;
      const d = dy > 0 ? 1 : -1;
      if (Math.abs(dy) < 4 || !can(d)) return;
      e.preventDefault();
      if (!done && !busy && Math.abs(dy) > 50) { done = true; step(d); }
    };
    const onKeyNav = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(input|textarea|select)$/i.test(t.tagName)) return;
      const d = e.key === "ArrowDown" || e.key === "PageDown" ? 1 : e.key === "ArrowUp" || e.key === "PageUp" ? -1 : 0;
      if (!d || !atTop() || !can(d)) return;
      e.preventDefault();
      if (!busy) step(d);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("keydown", onKeyNav);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      document.removeEventListener("keydown", onKeyNav);
    };
  }, [swipe, open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  /** Each page is an opaque panel that lands on top of the previous one (like the homepage album): nothing ever overlaps.
   * The panel owns its background, so the multiply-blended photos still melt into it. */
  const panel = (i: number, children: React.ReactNode) => (
    <div
      key={i}
      inert={i > slide}
      className="absolute inset-0 overflow-hidden bg-[#f3f3f1]"
      style={{ transform: i <= slide ? "translate3d(0,0,0)" : swipe ? "translate3d(0,100%,0)" : `translate3d(${rtl ? -100 : 100}%,0,0)`, transition: `transform ${SLIDE_MS}ms ${EASE}`, willChange: "transform" }}
    >
      {children}
    </div>
  );
  const go = (d: number) => setSlide((i) => (i + d + N) % N);
  const title = jacket ? "IRAQ '90 V2 JACKET" : product.title[lang];

  const uniq = jacket ? ["front", "back", "model", "side"].map(ph) : Array.from(new Set(gal));
  const g = (i: number) => (uniq.length ? uniq[i % uniq.length] : "");
  const closeUps0 = jacket ? ["iraq", "logo", "panel", "cuffs", "hem", "tag", "collar", "zip"].map(ph) : gal.slice(0, 8);
  const closeUps = closeUps0;
  const vlist = Array.from(new Set([...uniq, ...closeUps])).filter(Boolean);
  const [openViewer] = useState(() => (src: string) => setViewAt(src));
  // Decode every photo ahead of time so a page that slides in (or a fast swipe) never shows a blank frame.
  useEffect(() => {
    vlist.forEach((u) => { const im = new Image(); im.src = phSrc(u); im.decode?.().catch(() => {}); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vlist.join("|")]);

  const priceCard = (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          {jacket ? (
            <p className="text-[clamp(1.8rem,7cqw,2.6rem)] leading-[0.95] font-black tracking-tight uppercase" dir="ltr" style={{ fontFamily: "var(--font-schrifted), system-ui, sans-serif" }}>IRAQ &apos;90<br />V2 JACKET</p>
          ) : (
            <p className="text-[clamp(1.4rem,5.5cqw,2.2rem)] leading-[1.05] font-black tracking-tight">{product.title[lang]}</p>
          )}
        </div>
        <div className="text-end">
          <p className="text-[clamp(1.6rem,6cqw,2.2rem)] leading-none font-black tabular-nums" style={{ color: RED }}>{fmt(price)}</p>
          <p className="mt-1 text-xs opacity-60">{t.was} <s className="tabular-nums">{fmt(product.price)}</s> {t.iqd}</p>
        </div>
      </div>
      <p className="mt-4 text-sm opacity-75">{t.spots}</p>
      {sizes.length > 0 && (
        <>
          <p className="mt-5 mb-2 text-xs opacity-60">{t.size}</p>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label={t.size}>
            {sizes.slice(0, 4).map((x) => (
              <button key={x} type="button" role="radio" aria-checked={size === x} onClick={() => setSize(x)} className={`h-11 cursor-pointer border text-sm font-bold transition-colors ${size === x ? "border-black bg-black text-white" : "border-black/20 bg-white hover:border-black"}`}>{x}</button>
            ))}
          </div>
        </>
      )}
      {jacket && (
        <table className="mt-5 w-full text-xs" dir="ltr">
          <thead><tr className="border-y border-black/15 text-black/50"><th className="py-1.5 text-start font-normal">cm</th>{["S", "M", "L", "XL"].map((x) => <th key={x} className="py-1.5 text-center font-normal">{x}</th>)}</tr></thead>
          <tbody>
            {t.guideRows.map(([k, vals]) => (
              <tr key={k} className="border-b border-black/10"><td className="py-2 pe-2 text-start font-medium" dir={rtl ? "rtl" : "ltr"}>{k}</td>{vals.map((v, i) => <td key={i} className="py-2 text-center tabular-nums">{v}</td>)}</tr>
            ))}
          </tbody>
        </table>
      )}
      {sizes.length > 0 && (
        <div className="mt-4">
          <button type="button" onClick={() => setHelp((v) => !v)} aria-expanded={help} className="cursor-pointer text-sm font-bold underline underline-offset-4">{t.suggest}</button>
          {help && (
            <div className="mt-3 border border-black/15 bg-white p-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs opacity-70">{t.suggestHeight}<input inputMode="numeric" value={hCm} onChange={(e) => setHCm(e.target.value.replace(/\D/g, "").slice(0, 3))} className="mt-1 h-10 w-full border border-black/20 px-2 text-sm tabular-nums opacity-100 outline-none focus:border-black" dir="ltr" /></label>
                <label className="text-xs opacity-70">{t.suggestWeight}<input inputMode="numeric" value={wKg} onChange={(e) => setWKg(e.target.value.replace(/\D/g, "").slice(0, 3))} className="mt-1 h-10 w-full border border-black/20 px-2 text-sm tabular-nums opacity-100 outline-none focus:border-black" dir="ltr" /></label>
              </div>
              {suggested && (
                <p className="mt-3 text-sm">{t.suggestResult}: <button type="button" onClick={() => setSize(suggested)} className="ms-1 inline-flex h-8 min-w-10 cursor-pointer items-center justify-center bg-black px-2 text-sm font-bold text-white" dir="ltr">{suggested}</button></p>
              )}
              <p className="mt-2 text-[11px] opacity-55">{t.suggestNote}</p>
            </div>
          )}
        </div>
      )}
      <button type="button" disabled={over} onClick={() => setOpen(true)} className="mt-5 flex h-13 w-full cursor-pointer items-center justify-center gap-2 bg-[#0d0d0d] text-base font-bold text-white transition-colors hover:bg-black disabled:opacity-50">
        {t.reserve} <span dir="ltr">{size ?? ""}</span>
      </button>
      <p className="mt-3 text-xs opacity-60">{t.reserveNote}</p>
      {jacket && <p className="mt-2 text-xs leading-relaxed opacity-75">{t.delivery}</p>}
    </div>
  );

  const detailList = t.details.length === 0 ? null : (
    <div className="border-s-2 ps-5" style={{ borderColor: RED }}>
      <h2 className="text-2xl font-black">{t.detailsTitle}</h2>
      <dl className="mt-3 space-y-3">
        {t.details.map(([k, v]) => (
          <div key={k + v}>{k && <dt className="text-[15px] font-bold">{k}</dt>}<dd className="text-[13px] leading-relaxed opacity-70">{v}</dd></div>
        ))}
      </dl>
    </div>
  );

  const story = (
    <div className="border-s-2 ps-5" style={{ borderColor: RED }}>
      <h2 className="text-[clamp(1.6rem,5.5cqw,2.4rem)] leading-tight font-black">{t.storyTitle}</h2>
      <p className="mt-3 max-w-md text-sm leading-[1.9] opacity-75">{t.storyBody}</p>
      {jacket && <p lang="ar" dir="rtl" className="mt-4 text-2xl leading-snug opacity-30">{SLOGAN_AR}</p>}
    </div>
  );

  return (
    <ViewerCtx.Provider value={openViewer}>
    <div key={replayKey} dir={rtl ? "rtl" : "ltr"} lang={lang} className="site-font po-root @container relative min-h-full w-full overflow-x-clip bg-white @3xl:bg-[#f3f3f1] text-[#0d0d0d]">
      {/* top bar */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-5 @3xl:px-10">
        <div className="flex items-center gap-3">
          <span className="bg-[#b5121b] px-3 py-1.5 text-xs font-bold text-white">{t.tag}</span>
          <span className="hidden bg-white/85 px-2 py-1 text-xs @xl:inline">{t.first}</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-black.svg" alt="Capitres" className="h-3.5 w-auto" />
      </div>

      {/* ghost title */}

      {/* DESKTOP: slideshow */}
      <section ref={secRef} className="relative hidden h-[44rem] overflow-hidden @3xl:block" style={{ height: "max(44rem, 100dvh)" }}>
        <div className="absolute inset-0">
          {/* Regular products: every photo is shown whole (never cropped, never stacked on another), whatever the window size. */}
          {panel(0, <div className="absolute inset-0 grid grid-rows-[minmax(0,1fr)] grid-cols-[minmax(14rem,0.8fr)_1.6fr] items-center gap-8 px-[5%] pt-20 pb-36">
            <div className="min-w-0">
              <p className="text-[clamp(2rem,4.4cqw,3.6rem)] leading-[1.02] font-black text-black/80 uppercase [overflow-wrap:anywhere]" dir="ltr" style={{ fontFamily: "var(--font-schrifted), system-ui, sans-serif" }}>{ghost}</p>
              <p className="mt-3 text-base opacity-70">{t.heroSub}</p>
            </div>
            <Marquee urls={uniq} arrows className="h-full min-h-0 min-w-0" />
          </div>)}
          {panel(1, <div className="absolute inset-0 grid grid-rows-[minmax(0,1fr)] grid-cols-[1.1fr_minmax(16rem,0.9fr)_1.1fr] items-center gap-8 px-[5%] pt-20 pb-36">
            <div className="h-full min-h-0"><Ph src={g(2)} className="h-full w-full object-contain" /></div>
            <div className="min-w-0">{story}</div>
            <div className="h-full min-h-0"><Ph src={g(1)} className="h-full w-full object-contain" /></div>
          </div>)}
          {panel(2, <div className="absolute inset-0 grid grid-rows-[minmax(0,1fr)] grid-cols-[minmax(16rem,1fr)_1fr_1fr] items-center gap-8 px-[5%] pt-20 pb-36">
            <div className="min-w-0">{detailList ?? story}</div>
            <div className="h-full min-h-0"><Ph src={g(3)} className="h-full w-full object-contain" /></div>
            <div className="h-full min-h-0"><Ph src={g(0)} className="h-full w-full object-contain" /></div>
          </div>)}
          {panel(3, <div className="absolute inset-0 grid grid-rows-[minmax(0,1fr)] grid-cols-[minmax(19rem,1fr)_1.2fr_1.2fr] items-center gap-8 px-[5%] pt-20 pb-36">
            <div className="max-h-full min-w-0 overflow-y-auto">{priceCard}</div>
            <div className="h-full min-h-0"><Ph src={g(0)} className="h-full w-full object-contain" /></div>
            <div className="h-full min-h-0"><Ph src={g(2)} className="h-full w-full object-contain" /></div>
          </div>)}
        </div>
        <div className="absolute start-10 bottom-10 z-20 flex gap-3" dir="ltr">
          {swipe ? (
            <>
              <button type="button" aria-label="↑" onClick={() => go(-1)} className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white text-lg shadow-md">↑</button>
              <button type="button" aria-label="↓" onClick={() => go(1)} className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white text-lg shadow-md">↓</button>
            </>
          ) : (
            <>
              <button type="button" aria-label="‹" onClick={() => go(rtl ? 1 : -1)} className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white text-lg shadow-md">‹</button>
              <button type="button" aria-label="›" onClick={() => go(rtl ? -1 : 1)} className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white text-lg shadow-md">›</button>
            </>
          )}
        </div>
      </section>

      {/* MOBILE: stacked */}
      <section className="relative pt-16 @3xl:hidden">
          <Marquee urls={uniq} className="h-[min(30rem,70svh)]" />

        <div className="mt-6 px-5">
          <p className="text-4xl leading-none font-black text-black/70 uppercase" dir="ltr" style={{ fontFamily: "var(--font-schrifted), system-ui, sans-serif" }}>{ghost}</p>
          <p className="mt-2 text-sm opacity-70">{t.heroSub}</p>
        </div>
        <div className="mt-10 px-5">{story}</div>
        {uniq.length > 2 && <div className="mx-auto mt-6 h-[min(30rem,70svh)] px-3"><Ph src={g(2)} className="h-full w-full object-contain" /></div>}
        <div className="mt-8 px-5">{detailList}</div>
        <div className="mt-10 px-5">{priceCard}</div>
      </section>

      {/* close-ups */}
      <section className="relative px-5 pt-16 @3xl:px-10 @3xl:pt-24">
        <div className="flex items-end justify-between">
          <p className="text-[10px] tracking-[0.3em] opacity-50" dir="ltr">— {t.closeUp}</p>
          <h2 className="text-3xl font-black">{t.close}</h2>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-2 @3xl:grid-cols-4">
          {closeUps.map((u, i) => (
            <div key={i} className="aspect-[3/4] overflow-hidden bg-white"><Ph lazy src={u} className="h-full w-full object-contain" /></div>
          ))}
        </div>
      </section>

      {/* team sheet + size guide */}
      {jacket && <section className="relative grid gap-12 px-5 pt-16 @3xl:grid-cols-[1.6fr_1fr] @3xl:gap-14 @3xl:px-10 @3xl:pt-24">
        <div>
          <p className="mb-3 text-[10px] tracking-[0.3em] opacity-50" dir="ltr">— {t.team}</p>
          <dl className="border-t border-black/15">
            {t.teamRows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[5.5rem_1fr] gap-4 border-b border-black/15 py-4 @3xl:grid-cols-[8rem_1fr]">
                <dt className="font-bold">{k}</dt><dd className="text-sm leading-relaxed opacity-70">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <p className="mb-3 text-[10px] tracking-[0.3em] opacity-50" dir="ltr">— {t.guide}</p>
          <table className="w-full text-sm" dir="ltr">
            <thead><tr className="border-y border-black/15 text-black/50"><th className="py-2 text-start font-normal" />{["S", "M", "L", "XL"].map((x) => <th key={x} className="py-2 text-center font-normal">{x}</th>)}</tr></thead>
            <tbody>
              {t.guideRows.map(([k, vals]) => (
                <tr key={k} className="border-b border-black/15"><td className="py-3 pe-3 text-start font-medium" dir={rtl ? "rtl" : "ltr"}>{k}</td>{vals.map((v, i) => <td key={i} className="py-3 text-center tabular-nums">{v}</td>)}</tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs opacity-60">{t.guideNote}</p>
        </div>
      </section>}

      {/* signature */}
      <section className="relative px-5 pt-20 pb-40 text-center @3xl:pt-28">
        {jacket && (
          <>
            <p lang="ar" dir="rtl" className="text-5xl leading-snug @3xl:text-6xl">{SLOGAN_AR}</p>
          </>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-black.svg" alt="Capitres" className="mx-auto mt-8 h-3.5 w-auto" />
      </section>

      {/* bottom bar: a real fixed bar outside the scrolling page (rendered on the body), so fast scrolling can never move or clip it */}
      {mounted && createPortal(
        <div dir="ltr" className="site-font pointer-events-none fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-[320] flex flex-col gap-2 md:inset-x-auto md:end-10 md:w-[36rem]">
          {over && <p className="pointer-events-auto bg-[#7a1f1f] px-4 py-2 text-center text-xs font-semibold text-white" dir={rtl ? "rtl" : "ltr"}>{t.ended}</p>}
          <div role="timer" aria-live="off" className="pointer-events-auto flex items-center gap-4 bg-[#111] px-5 py-3 text-white shadow-lg">
            <span className="hidden min-w-0 flex-1 truncate text-xs opacity-70 md:block" dir={rtl ? "rtl" : "ltr"}>{jacket ? t.colours : ""}</span>
            <span className="hidden h-px w-24 bg-white/25 md:block"><span className="block h-px bg-[#b5121b] transition-all duration-700" style={{ width: `${((slide + 1) / N) * 100}%` }} /></span>
            <span dir="ltr" className="hidden gap-1 text-xs tabular-nums opacity-60 md:flex"><span>{pad(slide + 1)}</span><span>/</span><span>{pad(N)}</span></span>
            <span className="ms-auto text-xl leading-none font-black tabular-nums md:ms-0">{over ? "00:00:00" : `${pad(h)}:${pad(m)}:${pad(s)}`}</span>
            <button type="button" disabled={over} onClick={() => setOpen(true)} className="h-10 cursor-pointer bg-[#b5121b] px-5 text-sm font-bold text-white transition-colors hover:bg-[#8f0e15] disabled:opacity-50">{t.reserveShort}</button>
          </div>
        </div>,
        document.body,
      )}

      {viewAt !== null && vlist.length > 0 && <Viewer urls={vlist} start={Math.max(0, vlist.indexOf(viewAt))} onClose={() => setViewAt(null)} />}

      {/* order drawer */}
      {open && (
        <div className="fixed inset-0 z-[400] flex justify-end bg-black/50" role="dialog" aria-modal="true" aria-label={t.panelTitle} onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} dir={rtl ? "rtl" : "ltr"} lang={lang} className="site-font h-full w-full overflow-y-auto bg-[#f3f3f1] p-6 pb-10 text-[#0d0d0d] @3xl:max-w-md">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-black">{t.panelTitle}</h2>
              <button type="button" aria-label={t.closeBtn} onClick={() => setOpen(false)} className="-me-2 flex h-10 w-10 cursor-pointer items-center justify-center text-2xl hover:opacity-60">×</button>
            </div>
            <p className="mb-5 text-sm font-bold" dir="ltr" style={{ fontFamily: "var(--font-schrifted), system-ui, sans-serif" }}>{title}</p>
            <OrderPanel lang={lang} product={product} price={price} discount={discount} depositPct={deposit} maxQty={maxQty} who={who} skin={SKIN} title={title} orderCode={href ? code : undefined} initialSize={size} />
          </div>
        </div>
      )}
    </div>
    </ViewerCtx.Provider>
  );
}
