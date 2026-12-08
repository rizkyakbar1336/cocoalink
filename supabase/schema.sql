-- CocoaLink: jalankan di Supabase > SQL Editor
create type user_role as enum ('pembeli','penjual','admin');
create type order_status as enum ('menunggu_pembayaran','dibayar','diproses','dikirim','selesai','ditolak','dibatalkan','kedaluwarsa');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null, phone text, address text, avatar_url text,
  role user_role not null default 'pembeli',
  is_suspended boolean not null default false,
  last_seen timestamptz default now(), created_at timestamptz default now()
);
-- profil otomatis saat registrasi (role dari metadata, admin tidak bisa dipilih sendiri)
create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, full_name, phone, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.raw_user_meta_data->>'phone',
    case when new.raw_user_meta_data->>'role' = 'penjual' then 'penjual'::user_role else 'pembeli' end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create function is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from profiles where id = auth.uid() and role = 'admin') $$;

create table categories (id serial primary key, name text unique not null);
insert into categories(name) values ('Biji kakao basah'),('Biji kering fermentasi'),('Biji kering nonfermentasi'),
  ('Cocoa nibs'),('Cocoa powder'),('Cocoa butter'),('Produk olahan cokelat');

create table stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique not null references profiles on delete cascade,
  name text unique not null, description text, seller_type text, logo_url text,
  province text, regency text, district text, village text, contact text,
  is_verified boolean not null default false, verification_doc_url text,
  verification_status text not null default 'belum' check (verification_status in ('belum','diajukan','disetujui','ditolak')),
  verification_note text, avg_rating numeric(3,2) default 0, created_at timestamptz default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores on delete cascade,
  category_id int references categories, name text not null, description text,
  postharvest text check (postharvest in ('fermentasi','nonfermentasi','lainnya')),
  grade text, unit text not null default 'kg', weight_per_unit numeric,
  price numeric not null check (price >= 0), stock int not null default 0 check (stock >= 0),
  min_order int not null default 1 check (min_order >= 1),
  province text, regency text, district text, village text,
  images text[] default '{}' check (coalesce(array_length(images,1),0) <= 5),
  status text not null default 'aktif' check (status in ('aktif','nonaktif')),
  avg_rating numeric(3,2) default 0, deleted_at timestamptz, created_at timestamptz default now()
);
create index on products using gin (to_tsvector('indonesian', name || ' ' || coalesce(description,'')));

create table cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade default auth.uid(),
  product_id uuid not null references products on delete cascade,
  qty int not null check (qty > 0), unique(user_id, product_id)
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references profiles default auth.uid(),
  store_id uuid not null references stores,
  status order_status not null default 'menunggu_pembayaran',
  address text not null, note text, payment_method text, shipping_cost numeric default 0, total numeric not null,
  tracking_no text, reject_reason text, pay_deadline timestamptz default now() + interval '24 hours',
  created_at timestamptz default now()
);
create table order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references orders on delete cascade,
  product_id uuid references products, name text not null, price numeric not null, qty int not null
);
create table order_events (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references orders on delete cascade,
  status order_status not null, created_at timestamptz default now()
);

create table conversations (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references profiles, seller_id uuid not null references profiles,
  last_message_at timestamptz default now(), buyer_deleted boolean default false, seller_deleted boolean default false,
  unique(buyer_id, seller_id), check (buyer_id <> seller_id)
);
create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations on delete cascade,
  sender_id uuid not null references profiles default auth.uid(),
  kind text not null default 'teks' check (kind in ('teks','produk','pesanan')),
  body text check (char_length(body) <= 2000), product_id uuid references products, order_id uuid references orders,
  images text[] default '{}' check (coalesce(array_length(images,1),0) <= 5),
  read_at timestamptz, created_at timestamptz default now()
);
create index on messages(conversation_id, created_at);

-- rate limit 20 pesan/menit (6.3)
create function limit_messages() returns trigger language plpgsql as $$
begin
  if (select count(*) from messages where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Terlalu banyak pesan, coba lagi sebentar lagi';
  end if;
  update conversations set last_message_at = now() where id = new.conversation_id;
  return new;
end $$;
create trigger trg_limit before insert on messages for each row execute function limit_messages();

create function mark_conversation_read(cid uuid) returns void language sql security definer set search_path = public as
$$ update messages set read_at = now() where conversation_id = cid and sender_id <> auth.uid() and read_at is null
   and exists(select 1 from conversations c where c.id = cid and auth.uid() in (c.buyer_id, c.seller_id)) $$;

-- "Tanya Penjual": buat/ambil thread, lalu kirim kartu produk
create function start_chat(pid uuid) returns uuid language plpgsql security definer set search_path = public as $$
declare sid uuid; cid uuid;
begin
  select s.owner_id into sid from products p join stores s on s.id = p.store_id where p.id = pid;
  insert into conversations(buyer_id, seller_id) values (auth.uid(), sid)
    on conflict (buyer_id, seller_id) do update set buyer_deleted = false returning id into cid;
  insert into messages(conversation_id, sender_id, kind, product_id) values (cid, auth.uid(), 'produk', pid);
  return cid;
end $$;

create table quick_replies (id uuid primary key default gen_random_uuid(), seller_id uuid not null default auth.uid() references profiles, text text not null);
create table reviews (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references orders, product_id uuid not null references products,
  buyer_id uuid not null default auth.uid() references profiles, rating int not null check (rating between 1 and 5),
  comment text, images text[] default '{}', created_at timestamptz default now(), unique(order_id, product_id)
);
create table notifications (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles on delete cascade,
  title text not null, body text, link text, read_at timestamptz, created_at timestamptz default now()
);
create table reports (
  id uuid primary key default gen_random_uuid(), reporter_id uuid not null default auth.uid() references profiles,
  conversation_id uuid references conversations, message_id uuid references messages, reported_user uuid references profiles,
  reason text not null check (reason in ('penipuan','spam','transaksi_luar','lainnya')),
  status text not null default 'baru' check (status in ('baru','diproses','selesai')), created_at timestamptz default now()
);

-- ===== Row Level Security =====
alter table profiles enable row level security; alter table stores enable row level security;
alter table products enable row level security; alter table cart_items enable row level security;
alter table orders enable row level security; alter table order_items enable row level security;
alter table order_events enable row level security; alter table conversations enable row level security;
alter table messages enable row level security; alter table quick_replies enable row level security;
alter table reviews enable row level security; alter table notifications enable row level security;
alter table reports enable row level security; alter table categories enable row level security;

create policy "kategori publik" on categories for select using (true);
create policy "kategori admin" on categories for all using (is_admin());
create policy "profil: lihat" on profiles for select using (true);
create policy "profil: ubah sendiri" on profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()));
create policy "profil: admin" on profiles for update using (is_admin());
create policy "toko publik" on stores for select using (true);
create policy "toko: pemilik" on stores for all using (owner_id = auth.uid()) with check (owner_id = auth.uid() and is_verified = false);
create policy "toko: admin" on stores for all using (is_admin());
create policy "produk publik" on products for select using ((status='aktif' and deleted_at is null) or store_id in (select id from stores where owner_id = auth.uid()) or is_admin());
create policy "produk: pemilik" on products for all using (store_id in (select id from stores where owner_id = auth.uid())) with check (store_id in (select id from stores where owner_id = auth.uid()));
create policy "produk: admin" on products for update using (is_admin());
create policy "keranjang sendiri" on cart_items for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "pesanan: pihak terkait" on orders for select using (buyer_id = auth.uid() or store_id in (select id from stores where owner_id = auth.uid()) or is_admin());
create policy "pesanan: pembeli buat" on orders for insert with check (buyer_id = auth.uid());
create policy "pesanan: pihak terkait ubah" on orders for update using (buyer_id = auth.uid() or store_id in (select id from stores where owner_id = auth.uid()));
create policy "item pesanan" on order_items for select using (order_id in (select id from orders));
create policy "item pesanan: buat" on order_items for insert with check (order_id in (select id from orders where buyer_id = auth.uid()));
create policy "event pesanan" on order_events for select using (order_id in (select id from orders));
create policy "percakapan: peserta" on conversations for select using ((auth.uid() = buyer_id and not buyer_deleted) or (auth.uid() = seller_id and not seller_deleted));
create policy "percakapan: peserta ubah" on conversations for update using (auth.uid() in (buyer_id, seller_id));
create policy "pesan: peserta baca" on messages for select using (conversation_id in (select id from conversations where auth.uid() in (buyer_id, seller_id))
  or exists(select 1 from reports r where r.conversation_id = messages.conversation_id and is_admin()));  -- admin hanya lihat yang dilaporkan
create policy "pesan: peserta kirim" on messages for insert with check (sender_id = auth.uid() and conversation_id in (select id from conversations where auth.uid() in (buyer_id, seller_id)));
create policy "quick replies sendiri" on quick_replies for all using (seller_id = auth.uid());
create policy "ulasan publik" on reviews for select using (true);
create policy "ulasan: pembeli selesai" on reviews for insert with check (buyer_id = auth.uid() and exists(select 1 from orders o where o.id = order_id and o.buyer_id = auth.uid() and o.status = 'selesai'));
create policy "notifikasi sendiri" on notifications for select using (user_id = auth.uid());
create policy "notifikasi: tandai baca" on notifications for update using (user_id = auth.uid());
create policy "laporan: buat" on reports for insert with check (reporter_id = auth.uid());
create policy "laporan: admin" on reports for all using (is_admin());

-- ===== Realtime (chat + notifikasi) =====
alter publication supabase_realtime add table messages, notifications, conversations;

-- ===== Storage (1 GB gratis) =====
insert into storage.buckets(id, name, public) values ('product-images','product-images',true),('chat-images','chat-images',false),('verification-docs','verification-docs',false) on conflict do nothing;
-- Setelah akun pertama dibuat, jadikan admin: update profiles set role='admin' where id='<uuid>';
