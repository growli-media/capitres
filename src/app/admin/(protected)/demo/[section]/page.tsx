import { notFound } from "next/navigation";
import { AreaChart, BarList, DemoTable, Tile, card } from "../DemoParts";
import { DEMO_SECTIONS } from "../data";

export default async function DemoSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const s = DEMO_SECTIONS[section];
  if (!s) notFound();
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{s.title}</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{s.subtitle}</p>

      <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {s.kpis.map((k) => <Tile key={k.label} {...k} />)}
      </div>

      {(s.chart || s.bars) && (
        <div className={`mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 ${s.chart && s.bars ? "xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" : ""}`}>
          {s.chart && (
            <section className={`${card} p-5`}>
              <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-slate-100">{s.chart.title}</h2>
              <AreaChart values={s.chart.values} labels={s.chart.labels} />
            </section>
          )}
          {s.bars && (
            <section className={`${card} p-5`}>
              <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">{s.bars.title}</h2>
              <BarList items={s.bars.items} />
            </section>
          )}
        </div>
      )}

      <div className="mt-6">
        <DemoTable title={s.tableTitle} cols={s.cols} rows={s.rows} />
      </div>
    </div>
  );
}
