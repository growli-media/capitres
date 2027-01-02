import type { Product } from "@/lib/catalog/types";
import { Reveal } from "@/components/motion/Reveal";
import ProductCard from "./ProductCard";

/** "You may also like": a row of other products, on the product page and at the end of checkout. */
export default function YouMayAlsoLike({ title, products }: { title: string; products: Product[] }) {
  if (products.length === 0) return null;
  return (
    <section className="border-t border-line py-16 md:py-24">
      <div className="container-x">
        <Reveal>
          <h2 className="text-display mb-10 text-3xl md:text-4xl">{title}</h2>
        </Reveal>
        <ul className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-5 overflow-x-auto px-1 pb-2">
          {products.map((p) => (
            <li
              key={p.id}
              className="w-[68vw] shrink-0 snap-start sm:w-[42vw] lg:w-[29vw] xl:w-[23vw]"
            >
              <ProductCard
                product={p}
                sizes="(min-width: 1280px) 23vw, (min-width: 1024px) 29vw, (min-width: 640px) 42vw, 68vw"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
