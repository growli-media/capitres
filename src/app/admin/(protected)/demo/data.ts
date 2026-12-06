/** Sample content for demo mode. Everything here is made up. */
type Kind = "text" | "money" | "pill" | "mono" | "stars" | "muted";
export type DemoSection = {
  title: string;
  subtitle: string;
  kpis: { label: string; value: string; delta?: number; invert?: boolean; money?: boolean; accent?: boolean }[];
  chart?: { title: string; values: number[]; labels: string[] };
  bars?: { title: string; items: { label: string; value: string; pct: number }[] };
  tableTitle: string;
  cols: { key: string; label: string; kind?: Kind }[];
  rows: Record<string, string>[];
};

const W = [4, 5, 3, 6, 8, 7, 9, 6, 7, 10, 9, 8, 11, 10, 12, 14, 13, 12, 15, 14, 16, 18, 17, 16, 19, 21, 20, 22, 24, 23];
const VIS = [620, 700, 650, 810, 980, 940, 1010, 890, 930, 1200, 1150, 1080, 1260, 1190, 1340, 1420, 1380, 1310, 1500, 1460, 1580, 1700, 1650, 1590, 1720, 1810, 1790, 1860, 1950, 1900];
const REV = [310, 340, 295, 410, 520, 480, 455, 390, 430, 610, 580, 540, 495, 520, 660, 720, 690, 610, 575, 640, 780, 830, 760, 700, 745, 810, 905, 880, 820, 940];
const DATES = ["6 Nov", "13 Nov", "20 Nov", "27 Nov", "4 Dec"];

export const DEMO_SECTIONS: Record<string, DemoSection> = {
  orders: {
    title: "Orders", subtitle: "Newest first.",
    kpis: [{ label: "Orders this month", value: "312", delta: 18 }, { label: "Waiting to ship", value: "14" }, { label: "Delivered", value: "268", delta: 9 }, { label: "Refunded", value: "6", delta: -2, invert: true }],
    chart: { title: "Orders per day", values: W, labels: DATES },
    tableTitle: "Orders",
    cols: [{ key: "id", label: "Order", kind: "mono" }, { key: "who", label: "Customer" }, { key: "items", label: "Items", kind: "muted" }, { key: "city", label: "City", kind: "muted" }, { key: "total", label: "Total", kind: "money" }, { key: "status", label: "Status", kind: "pill" }, { key: "date", label: "Date", kind: "muted" }],
    rows: [
      { id: "#CT-1042", who: "Ali H.", items: "Iraq 84 Jersey · L", city: "Baghdad", total: "IQD 65,000", status: "Paid", date: "Today, 14:32" },
      { id: "#CT-1041", who: "Zainab M.", items: "Heritage Tee ×2", city: "Erbil", total: "IQD 104,000", status: "Shipped", date: "Today, 11:05" },
      { id: "#CT-1040", who: "Omar K.", items: "Iraq 70 Tee · M", city: "Basra", total: "IQD 55,000", status: "Processing", date: "Yesterday" },
      { id: "#CT-1039", who: "Sara A.", items: "90's Jacket · S", city: "Sulaymaniyah", total: "IQD 140,000", status: "Delivered", date: "Yesterday" },
      { id: "#CT-1038", who: "Hassan R.", items: "Amo Baba Tee · XL", city: "Mosul", total: "IQD 39,000", status: "Pending", date: "2 days ago" },
      { id: "#CT-1037", who: "Noor T.", items: "Gift card 25,000", city: "Baghdad", total: "IQD 25,000", status: "Paid", date: "2 days ago" },
      { id: "#CT-1036", who: "Layla F.", items: "Iraq 40 Jersey · M", city: "Kirkuk", total: "IQD 75,000", status: "Delivered", date: "3 days ago" },
      { id: "#CT-1035", who: "Yusuf D.", items: "Heritage Tee · L", city: "Najaf", total: "IQD 52,000", status: "Refunded", date: "4 days ago" },
    ],
  },
  abandoned: {
    title: "Abandoned carts", subtitle: "People who added to cart and left.",
    kpis: [{ label: "Abandoned this month", value: "47", delta: -8, invert: true }, { label: "Recovered", value: "11", delta: 22 }, { label: "Value left behind", value: "IQD 2,860,000", money: true }, { label: "Recovery rate", value: "23%", delta: 4 }],
    tableTitle: "Carts",
    cols: [{ key: "who", label: "Customer" }, { key: "phone", label: "WhatsApp", kind: "mono" }, { key: "items", label: "In the cart", kind: "muted" }, { key: "total", label: "Value", kind: "money" }, { key: "when", label: "Left", kind: "muted" }, { key: "status", label: "Status", kind: "pill" }],
    rows: [
      { who: "Mustafa A.", phone: "+964 750 ••• 2210", items: "Iraq 84 Jersey · XL", total: "IQD 65,000", when: "20 min ago", status: "In cart" },
      { who: "Rand S.", phone: "+964 771 ••• 8841", items: "Heritage Tee ×2", total: "IQD 104,000", when: "2 h ago", status: "Reminded" },
      { who: "Karrar J.", phone: "+964 780 ••• 3307", items: "90's Jacket · L", total: "IQD 140,000", when: "Yesterday", status: "Reminded" },
      { who: "Dina W.", phone: "+964 782 ••• 9015", items: "Amo Baba Tee · M", total: "IQD 39,000", when: "Yesterday", status: "Recovered" },
      { who: "Bilal Q.", phone: "+964 750 ••• 6642", items: "Iraq 70 Tee · S", total: "IQD 55,000", when: "3 days ago", status: "Expired" },
    ],
  },
  revenue: {
    title: "Revenue", subtitle: "Paid orders only.",
    kpis: [{ label: "Revenue", value: "IQD 18,640,000", delta: 24, accent: true, money: true }, { label: "Shipping collected", value: "IQD 1,120,000", delta: 9, money: true }, { label: "Discounts given", value: "IQD 640,000", delta: -3, invert: true, money: true }, { label: "Refunds", value: "IQD 190,000", delta: -12, invert: true, money: true }],
    chart: { title: "Revenue per day (thousand IQD)", values: REV, labels: DATES },
    bars: { title: "Revenue by product", items: [{ label: "Iraq 84 Jersey", value: "IQD 4.2M", pct: 100 }, { label: "Heritage Tee", value: "IQD 3.1M", pct: 74 }, { label: "90's Jacket", value: "IQD 2.6M", pct: 62 }, { label: "Amo Baba Tee", value: "IQD 1.9M", pct: 45 }, { label: "Iraq 70 Tee", value: "IQD 1.4M", pct: 33 }] },
    tableTitle: "Revenue by week",
    cols: [{ key: "week", label: "Week" }, { key: "orders", label: "Orders", kind: "muted" }, { key: "gross", label: "Revenue", kind: "money" }, { key: "aov", label: "Avg. order", kind: "money" }],
    rows: [
      { week: "28 Nov – 4 Dec", orders: "84", gross: "IQD 5,210,000", aov: "IQD 62,000" },
      { week: "21 – 27 Nov", orders: "79", gross: "IQD 4,680,000", aov: "IQD 59,200" },
      { week: "14 – 20 Nov", orders: "76", gross: "IQD 4,390,000", aov: "IQD 57,800" },
      { week: "7 – 13 Nov", orders: "73", gross: "IQD 4,360,000", aov: "IQD 59,700" },
    ],
  },
  analytics: {
    title: "Analytics", subtitle: "Who visits and what they do.",
    kpis: [{ label: "Visitors", value: "24,810", delta: 12 }, { label: "Page views", value: "81,420", delta: 15 }, { label: "Conversion", value: "1.3%", delta: 18 }, { label: "Bounce rate", value: "41%", delta: -4, invert: true }],
    chart: { title: "Visitors per day", values: VIS, labels: DATES },
    bars: { title: "Where visitors come from", items: [{ label: "Instagram", value: "46%", pct: 46 }, { label: "Direct", value: "21%", pct: 21 }, { label: "WhatsApp", value: "14%", pct: 14 }, { label: "Google", value: "11%", pct: 11 }, { label: "TikTok", value: "8%", pct: 8 }] },
    tableTitle: "Top pages",
    cols: [{ key: "page", label: "Page", kind: "mono" }, { key: "views", label: "Views", kind: "muted" }, { key: "time", label: "Time on page", kind: "muted" }, { key: "exit", label: "Exit rate", kind: "muted" }],
    rows: [
      { page: "/en", views: "21,300", time: "0:48", exit: "32%" },
      { page: "/en/shop", views: "14,820", time: "1:22", exit: "28%" },
      { page: "/en/products/iraq-84-jersey", views: "9,105", time: "1:51", exit: "24%" },
      { page: "/en/ig", views: "6,940", time: "0:21", exit: "44%" },
      { page: "/en/size-guide", views: "3,210", time: "1:09", exit: "18%" },
    ],
  },
  reviews: {
    title: "Reviews", subtitle: "What customers say.",
    kpis: [{ label: "Average rating", value: "4.8 ★", delta: 2 }, { label: "Reviews", value: "186", delta: 14 }, { label: "Waiting for approval", value: "3" }, { label: "5-star share", value: "87%" }],
    tableTitle: "Latest reviews",
    cols: [{ key: "who", label: "Customer" }, { key: "product", label: "Product", kind: "muted" }, { key: "stars", label: "Rating", kind: "stars" }, { key: "text", label: "Review" }, { key: "status", label: "Status", kind: "pill" }],
    rows: [
      { who: "Ali H.", product: "Iraq 84 Jersey", stars: "5", text: "Quality is unreal, fits perfectly.", status: "Approved" },
      { who: "Zainab M.", product: "Heritage Tee", stars: "5", text: "Soft, heavy cotton. Fast delivery to Erbil.", status: "Approved" },
      { who: "Omar K.", product: "90's Jacket", stars: "4", text: "Great jacket, runs a little big.", status: "Pending" },
      { who: "Sara A.", product: "Amo Baba Tee", stars: "5", text: "Love the design.", status: "Pending" },
      { who: "Hassan R.", product: "Iraq 70 Tee", stars: "3", text: "Nice but the colour is darker than the photos.", status: "Pending" },
    ],
  },
  messages: {
    title: "Messages", subtitle: "From the contact form.",
    kpis: [{ label: "This month", value: "58", delta: 6 }, { label: "Unanswered", value: "5" }, { label: "Avg. reply time", value: "2 h 10 min", delta: -15, invert: true }, { label: "Answered", value: "91%" }],
    tableTitle: "Inbox",
    cols: [{ key: "who", label: "From" }, { key: "subject", label: "Subject" }, { key: "channel", label: "Channel", kind: "muted" }, { key: "when", label: "Received", kind: "muted" }, { key: "status", label: "Status", kind: "pill" }],
    rows: [
      { who: "Mustafa A.", subject: "Which size for 182 cm / 80 kg?", channel: "Contact form", when: "12 min ago", status: "Unread" },
      { who: "Rand S.", subject: "Can I change my delivery address?", channel: "Contact form", when: "1 h ago", status: "Unread" },
      { who: "Karrar J.", subject: "Wholesale for a football club", channel: "Contact form", when: "Yesterday", status: "Waiting" },
      { who: "Dina W.", subject: "Thank you!", channel: "Contact form", when: "Yesterday", status: "Answered" },
      { who: "Bilal Q.", subject: "Return a size M", channel: "Contact form", when: "3 days ago", status: "Answered" },
    ],
  },
  products: {
    title: "Products", subtitle: "Changes go live on the site immediately.",
    kpis: [{ label: "Live products", value: "24" }, { label: "Sizes low on stock", value: "6" }, { label: "Sold out", value: "2", invert: true }, { label: "Stock value", value: "IQD 31,400,000", money: true }],
    tableTitle: "Catalog",
    cols: [{ key: "name", label: "Product" }, { key: "cat", label: "Category", kind: "muted" }, { key: "price", label: "Price", kind: "money" }, { key: "stock", label: "Stock", kind: "muted" }, { key: "status", label: "Status", kind: "pill" }],
    rows: [
      { name: "Iraq 84 Jersey", cat: "jerseys", price: "IQD 75,000", stock: "In stock · 42", status: "Live" },
      { name: "Heritage Tee", cat: "tees", price: "IQD 52,000", stock: "In stock · 71", status: "Live" },
      { name: "90's Jacket", cat: "outerwear", price: "IQD 140,000", stock: "Low · 5 left", status: "Low" },
      { name: "Amo Baba Tee", cat: "tees", price: "IQD 39,000", stock: "In stock · 38", status: "Live" },
      { name: "Iraq 88 Tee", cat: "tees", price: "IQD 55,000", stock: "Sold out", status: "Sold out" },
      { name: "Capitres Gift Card", cat: "gift-cards", price: "IQD 25,000", stock: "Digital", status: "Live" },
      { name: "Winter Drop Hoodie", cat: "outerwear", price: "IQD 95,000", stock: "Not yet", status: "Draft" },
    ],
  },
  collections: {
    title: "Collections", subtitle: "Groups of products shown on the site.",
    kpis: [{ label: "Collections", value: "6" }, { label: "Products inside", value: "24" }, { label: "Most viewed", value: "Royal Era" }, { label: "Scheduled", value: "1" }],
    tableTitle: "Collections",
    cols: [{ key: "name", label: "Collection" }, { key: "count", label: "Products", kind: "muted" }, { key: "views", label: "Views (30 d)", kind: "muted" }, { key: "status", label: "Status", kind: "pill" }],
    rows: [
      { name: "Royal Era", count: "8", views: "9,420", status: "Live" },
      { name: "Heritage", count: "6", views: "6,180", status: "Live" },
      { name: "Terrace Classics", count: "5", views: "3,990", status: "Live" },
      { name: "Winter Drop", count: "4", views: "—", status: "Scheduled" },
      { name: "Archive", count: "12", views: "410", status: "Archived" },
    ],
  },
  categories: {
    title: "Categories", subtitle: "How the shop is filtered.",
    kpis: [{ label: "Categories", value: "5" }, { label: "Best seller", value: "Jerseys" }, { label: "Smallest", value: "Gift cards" }, { label: "Uncategorised", value: "0" }],
    tableTitle: "Categories",
    cols: [{ key: "name", label: "Category" }, { key: "products", label: "Products", kind: "muted" }, { key: "sales", label: "Sales (30 d)", kind: "money" }, { key: "status", label: "Status", kind: "pill" }],
    rows: [
      { name: "Jerseys", products: "7", sales: "IQD 6,300,000", status: "Live" },
      { name: "Tees", products: "9", sales: "IQD 6,900,000", status: "Live" },
      { name: "Outerwear", products: "5", sales: "IQD 4,100,000", status: "Live" },
      { name: "Accessories", products: "2", sales: "IQD 980,000", status: "Live" },
      { name: "Gift cards", products: "1", sales: "IQD 360,000", status: "Live" },
    ],
  },
  "promo-codes": {
    title: "Promo codes", subtitle: "Discounts customers can use at checkout.",
    kpis: [{ label: "Active codes", value: "4" }, { label: "Times used", value: "238", delta: 31 }, { label: "Discount given", value: "IQD 640,000", money: true }, { label: "Revenue from codes", value: "IQD 5,900,000", money: true }],
    tableTitle: "Codes",
    cols: [{ key: "code", label: "Code", kind: "mono" }, { key: "off", label: "Discount" }, { key: "used", label: "Used", kind: "muted" }, { key: "ends", label: "Ends", kind: "muted" }, { key: "status", label: "Status", kind: "pill" }],
    rows: [
      { code: "MEMBER10", off: "10% off", used: "164", ends: "No end", status: "Active" },
      { code: "WELCOME5", off: "5,000 IQD off", used: "48", ends: "31 Dec", status: "Active" },
      { code: "RAMADAN", off: "15% off", used: "22", ends: "Ended", status: "Expired" },
      { code: "TEAM-IRAQ", off: "20% off", used: "4", ends: "15 Dec", status: "Active" },
    ],
  },
  posts: {
    title: "Journal", subtitle: "Stories and news on the site.",
    kpis: [{ label: "Published", value: "12" }, { label: "Drafts", value: "2" }, { label: "Views (30 d)", value: "4,310", delta: 21 }, { label: "Best read", value: "Royal Era story" }],
    tableTitle: "Posts",
    cols: [{ key: "title", label: "Title" }, { key: "author", label: "Author", kind: "muted" }, { key: "views", label: "Views", kind: "muted" }, { key: "date", label: "Date", kind: "muted" }, { key: "status", label: "Status", kind: "pill" }],
    rows: [
      { title: "The Royal Era: how the kit was born", author: "Capitres", views: "1,920", date: "28 Nov", status: "Published" },
      { title: "Why football and fashion belong together", author: "Capitres", views: "1,140", date: "14 Nov", status: "Published" },
      { title: "Winter Drop preview", author: "Capitres", views: "—", date: "Scheduled 12 Dec", status: "Scheduled" },
      { title: "Behind the scenes: the shoot", author: "Capitres", views: "—", date: "—", status: "Draft" },
    ],
  },
  legal: {
    title: "Pages", subtitle: "Policies and info pages.",
    kpis: [{ label: "Pages", value: "4" }, { label: "Languages", value: "3" }, { label: "Last edited", value: "12 Nov" }, { label: "Missing translations", value: "0" }],
    tableTitle: "Pages",
    cols: [{ key: "title", label: "Page" }, { key: "path", label: "Address", kind: "mono" }, { key: "langs", label: "Languages", kind: "muted" }, { key: "edited", label: "Last edited", kind: "muted" }, { key: "status", label: "Status", kind: "pill" }],
    rows: [
      { title: "Privacy policy", path: "/privacy", langs: "EN · AR · KU", edited: "12 Nov", status: "Published" },
      { title: "Terms & conditions", path: "/terms", langs: "EN · AR · KU", edited: "12 Nov", status: "Published" },
      { title: "Shipping & returns", path: "/shipping-returns", langs: "EN · AR · KU", edited: "2 Nov", status: "Published" },
      { title: "Size guide", path: "/size-guide", langs: "EN · AR · KU", edited: "28 Oct", status: "Published" },
    ],
  },
  notes: {
    title: "Notes", subtitle: "Shared notes for the team.",
    kpis: [{ label: "Notes", value: "9" }, { label: "Pinned", value: "2" }, { label: "Edited today", value: "3" }, { label: "Contributors", value: "3" }],
    tableTitle: "Notes",
    cols: [{ key: "title", label: "Note" }, { key: "by", label: "By", kind: "muted" }, { key: "edited", label: "Edited", kind: "muted" }, { key: "status", label: "Status", kind: "pill" }],
    rows: [
      { title: "Winter Drop: photo shot list", by: "Hasan", edited: "Today", status: "Active" },
      { title: "Courier prices, December", by: "Mariam", edited: "Yesterday", status: "Active" },
      { title: "Ideas: member club perks", by: "Hasan", edited: "3 days ago", status: "Draft" },
      { title: "Old: Ramadan campaign notes", by: "Mariam", edited: "2 months ago", status: "Archived" },
    ],
  },
  team: {
    title: "Team", subtitle: "Who can sign in and what they can do.",
    kpis: [{ label: "Members", value: "4" }, { label: "Signed in today", value: "3" }, { label: "With 2-step sign-in", value: "4 / 4" }, { label: "Invites waiting", value: "1" }],
    tableTitle: "Members",
    cols: [{ key: "name", label: "Name" }, { key: "role", label: "Role", kind: "muted" }, { key: "access", label: "Access", kind: "muted" }, { key: "last", label: "Last seen", kind: "muted" }, { key: "status", label: "Status", kind: "pill" }],
    rows: [
      { name: "Capitres Owner", role: "Owner", access: "Everything", last: "Now", status: "Owner" },
      { name: "Mariam K.", role: "Store manager", access: "Orders, products, reviews", last: "2 h ago", status: "Active" },
      { name: "Hasan (Growli Media)", role: "Agency", access: "Everything except team", last: "Today", status: "Active" },
      { name: "Yousif N.", role: "Support", access: "Orders, messages", last: "Invited", status: "Pending" },
    ],
  },
};
