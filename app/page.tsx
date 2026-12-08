import Link from "next/link";
import { ShieldCheck, MessageSquareText, MapPin, Camera } from "lucide-react";

const grades = [
  { name: "Biji kering fermentasi", origin: "Kolaka, Sulawesi Tenggara", price: "Rp 68.000/kg", min: "Min. 100 kg", tone: "bg-[#4a2c1d]" },
  { name: "Cocoa nibs", origin: "Pidie, Aceh", price: "Rp 95.000/kg", min: "Min. 25 kg", tone: "bg-[#6b4429]" },
  { name: "Cocoa butter", origin: "Tabanan, Bali", price: "Rp 180.000/kg", min: "Min. 10 kg", tone: "bg-[#c9993a]" },
];
const perks = [
  { icon: MessageSquareText, t: "Tanya langsung dari halaman produk", d: "Kartu produk otomatis muncul di chat, jadi penjual tahu persis yang Anda maksud." },
  { icon: Camera, t: "Kirim foto kondisi biji", d: "Cek warna, jamur, dan kadar air sebelum memesan." },
  { icon: MapPin, t: "Filter sentra produksi", d: "Temukan kakao dari Sulawesi, Sumatera, dan daerah lain lengkap dengan asal desa." },
  { icon: ShieldCheck, t: "Penjual terverifikasi", d: "Admin memeriksa KTP, kelompok tani, atau koperasi sebelum lencana diberikan." },
];

export default function Home() {
  return (
    <>
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 md:grid-cols-[1.2fr_1fr]">
          <div>
            <h1 className="text-4xl font-bold leading-[1.05] md:text-6xl">Kakao dari kebun, tanpa rantai panjang.</h1>
            <p className="mt-6 max-w-[52ch] text-lg text-primary-foreground/80">
              Pembeli bertanya langsung ke petani, koperasi, dan UMKM pengolahan, lalu memesan dengan minimal order yang jelas.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/produk" className="rounded-lg bg-accent px-6 py-3 font-medium text-accent-foreground hover:brightness-95">Lihat katalog</Link>
              <Link href="/daftar?role=penjual" className="rounded-lg border border-primary-foreground/30 px-6 py-3 font-medium hover:bg-primary-foreground/10">Buka toko</Link>
            </div>
          </div>
          {/* Hero: tampilan chat berbasis produk, fitur paling khas CocoaLink */}
          <div className="rounded-2xl bg-card p-4 text-foreground shadow-2xl" aria-label="Contoh percakapan">
            <div className="flex gap-3 rounded-xl bg-muted p-3">
              <div className="h-14 w-14 shrink-0 rounded-lg bg-[#4a2c1d]" />
              <div className="text-sm"><p className="font-semibold">Biji kering fermentasi, grade A</p><p className="text-muted-foreground">Rp 68.000/kg · Kolaka</p></div>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-primary-foreground">Kadar airnya berapa? Bisa kirim foto?</p>
              <p className="w-fit max-w-[80%] rounded-2xl rounded-bl-sm bg-muted px-3 py-2">Kadar air 7%. Foto panen kemarin saya kirim ya ✓✓</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-20">
        <h2 className="text-3xl font-bold">Sedang tersedia</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {grades.map((g) => (
            <Link key={g.name} href="/produk" className="group overflow-hidden rounded-lg border bg-card">
              <div className={`h-40 ${g.tone}`} />
              <div className="p-5">
                <h3 className="font-display text-lg font-semibold">{g.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{g.origin}</p>
                <p className="mt-4 font-semibold text-primary">{g.price} <span className="ml-1 text-xs font-normal text-muted-foreground">{g.min}</span></p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-20 grid max-w-6xl gap-x-12 gap-y-8 px-4 md:grid-cols-2">
        {perks.map(({ icon: I, t, d }) => (
          <div key={t} className="flex gap-4">
            <I className="mt-1 h-6 w-6 shrink-0 text-primary" />
            <div><h3 className="font-display text-lg font-semibold">{t}</h3><p className="mt-1 max-w-[60ch] text-muted-foreground">{d}</p></div>
          </div>
        ))}
      </section>
    </>
  );
}
