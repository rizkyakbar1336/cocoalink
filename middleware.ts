import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// RBAC (fitur 1.3): peran dibaca dari tabel profiles
const RULES: Record<string, string[]> = {
  "/penjual": ["penjual"], "/admin": ["admin"],
  "/keranjang": ["pembeli", "penjual"], "/chat": ["pembeli", "penjual"], "/pesanan": ["pembeli", "penjual"],
};
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (c) => { res = NextResponse.next({ request: req }); c.forEach(({ name, value, options }) => res.cookies.set(name, value, options)); },
    },
  });
  const { data: { user } } = await sb.auth.getUser();
  const key = Object.keys(RULES).find((p) => req.nextUrl.pathname.startsWith(p));
  if (!key) return res;
  if (!user) return NextResponse.redirect(new URL("/masuk", req.url));
  const { data: p } = await sb.from("profiles").select("role,is_suspended").eq("id", user.id).single();
  if (!p || p.is_suspended || !RULES[key].includes(p.role)) return NextResponse.redirect(new URL("/403", req.url));
  return res;
}
export const config = { matcher: ["/((?!_next|favicon.ico|.*\\..*).*)"] };
