import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { rupiah } from "@/lib/utils";
import { BadgeCheck } from "lucide-react";

type SP = { q?: string; kategori?: string; metode?: string; provinsi?: string; verif?: string; sort?: string; min?: string; max?: string };

export default async function Katalog({ searchParams: s }: { searchParams: SP }) {
  const sb = supabaseServer();
  let q = sb.from("products")
    .select("id,name,price,unit,min_order,province,regency,grade,avg_rating,images,stores!inner(name,is_verified)")
    .eq("status", "aktif").is("deleted_at", null);
  if (s.q) q = q.or(`name.ilike.%${s.q}%,description.ilike.%${s.q}%`);
  if (s.kategori) q = q.eq("category_id", s.kategori);
  if (s.metode) q = q.eq("postharvest", s.metode);
  if (s.provinsi) q = q.eq("province", s.provinsi);
  if (s.verif) q = q.eq("stores.is_verified", true);
  if (s.min) q = q.gte("price", +s.min);
  if (s.max) q = q.lte("price", +s.max);
  const order = { murah: ["price", true], mahal: ["price", false], rating: ["avg_rating", false] }[s.sort ?? ""] ?? ["created_at", false];
  const { data: items } = await q.order(order[0] as string, { ascending: order[1] as boolean }).limit(24);

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[240px_1fr]">
      <form className="space-y-4 text-sm md:sticky md:top-24 md:self-start">
        <input name="q" defaultValue={s.q} placeholder="Cari produk kakao" className="w-full rounded-md border bg-card px-3 py-2" />
        <select name="metode" defaultValue={s.metode} className="w-full rounded-md border bg-card px-3 py-2">
          <option value="">Semua metode pascapanen</option><option value="fermentasi">Fermentasi</option><option value="nonfermentasi">Nonfermentasi</option>
        </select>
        <input name="provinsi" defaultValue={s.provinsi} placeholder="Provinsi, mis. Sulawesi Tenggara" className="w-full rounded-md border bg-card px-3 py-2" />
        <select name="sort" defaultValue={s.sort} className="w-full rounded-md border bg-card px-3 py-2">
          <option value="">Terbaru</option><option value="murah">Harga termurah</option><option value="mahal">Harga termahal</option><option value="rating">Rating tertinggi</option>
        </select>
        <label className="flex items-center gap-2"><input type="checkbox" name="verif" value="1" defaultChecked={!!s.verif} /> Toko terverifikasi saja</label>
        <button className="w-full rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground">Terapkan filter</button>
      </form>

      <div>
        {!items?.length ? (
          <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">Belum ada produk yang cocok. Coba kurangi filter.</p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p: any) => (
              <li key={p.id}>
                <Link href={`/produk/${p.id}`} className="block overflow-hidden rounded-lg border bg-card transition-colors hover:border-primary">
                  <div className="aspect-[4/3] bg-muted bg-cover bg-center" style={{ backgroundImage: `url(${p.images?.[0] ?? ""})` }} />
                  <div className="p-4">
                    <h3 className="line-clamp-2 font-display font-semibold">{p.name}</h3>
                    <p className="mt-1 font-semibold text-primary">{rupiah(p.price)}<span className="text-xs font-normal text-muted-foreground">/{p.unit}</span></p>
                    <p className="mt-1 text-xs text-muted-foreground">Min. order {p.min_order} {p.unit} · {p.regency}, {p.province}</p>
                    <p className="mt-2 flex items-center gap-1 text-xs">{p.stores.name}{p.stores.is_verified && <BadgeCheck className="h-4 w-4 text-accent" aria-label="Terverifikasi" />}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
