import "./globals.css";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import Link from "next/link";
import { Leaf, Bell, ShoppingBasket, MessageCircle } from "lucide-react";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans" });

export const metadata = { title: "CocoaLink — Marketplace Kakao Indonesia", description: "Beli kakao langsung dari petani, koperasi, dan UMKM pengolahan." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${display.variable} ${sans.variable}`}>
      <body>
        <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
          <nav className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
            <Link href="/" className="flex items-center gap-2 font-display text-xl font-bold text-primary">
              <Leaf className="h-5 w-5" /> CocoaLink
            </Link>
            <div className="ml-4 hidden gap-5 text-sm text-muted-foreground md:flex">
              <Link href="/produk" className="hover:text-foreground">Katalog</Link>
              <Link href="/toko" className="hover:text-foreground">Toko</Link>
            </div>
            <div className="ml-auto flex items-center gap-1">
              <Link href="/chat" aria-label="Chat" className="rounded-md p-2 hover:bg-muted"><MessageCircle className="h-5 w-5" /></Link>
              <Link href="/keranjang" aria-label="Keranjang" className="rounded-md p-2 hover:bg-muted"><ShoppingBasket className="h-5 w-5" /></Link>
              <Link href="/notifikasi" aria-label="Notifikasi" className="rounded-md p-2 hover:bg-muted"><Bell className="h-5 w-5" /></Link>
              <Link href="/masuk" className="ml-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">Masuk</Link>
            </div>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="mt-24 border-t py-10 text-sm text-muted-foreground">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-4">
            <span>© 2026 CocoaLink</span>
            <span className="flex gap-4"><Link href="/privasi">Kebijakan privasi</Link><Link href="/syarat">Syarat layanan</Link></span>
          </div>
        </footer>
      </body>
    </html>
  );
}
