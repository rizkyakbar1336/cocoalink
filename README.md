# CocoaLink

Marketplace kakao: Next.js 14 (App Router) + Tailwind + shadcn/ui + Supabase (Auth, Postgres, Realtime, Storage).

## Mulai
1. Buat proyek di supabase.com (paket Free), buka **SQL Editor**, jalankan `supabase/schema.sql`.
2. `cp .env.example .env.local`, isi URL dan anon key (Project Settings > API).
3. `npm install`
4. `npx shadcn@latest init` lalu `npx shadcn@latest add button input dialog dropdown-menu badge tabs sonner table select`
5. `npm run dev` lalu buka http://localhost:3000
6. Daftar satu akun, lalu jadikan admin lewat SQL (baris terakhir schema.sql).
7. Deploy gratis: Vercel Hobby, set dua env var yang sama.

## Biaya
Semua gratis: Next.js, React, Tailwind, shadcn/ui, lucide (open source), Supabase Free (500 MB DB, 1 GB storage, Realtime 200 koneksi), Vercel Hobby, Google Fonts.
Catatan: proyek Supabase Free dijeda bila 7 hari tanpa aktivitas.

## Status fitur
Sudah: skema lengkap + RLS, RBAC middleware, landing, katalog + filter, chat realtime (centang baca, mengetik, peringatan transaksi luar, rate limit).
Belum (urutan prioritas PDF): auth pages, toko/produk CRUD, detail produk, keranjang/checkout, pesanan, inbox, notifikasi, ulasan, dashboard admin.
