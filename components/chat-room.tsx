"use client";
import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Send, Check, CheckCheck, ShieldAlert } from "lucide-react";

type Msg = { id: string; sender_id: string; body: string | null; read_at: string | null; created_at: string };
// Fitur 6.7: deteksi nomor HP / rekening
const OUTSIDE = /(\+?62|0)8\d{8,11}|\b\d{10,16}\b/;

export function ChatRoom({ conversationId, me, initial }: { conversationId: string; me: string; initial: Msg[] }) {
  const sb = supabaseBrowser();
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    sb.rpc("mark_conversation_read", { cid: conversationId });
    const ch = sb.channel(`chat:${conversationId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        (e) => { setMsgs((m) => m.some((x) => x.id === e.new.id) ? m : [...m, e.new as Msg]); sb.rpc("mark_conversation_read", { cid: conversationId }); })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        (e) => setMsgs((m) => m.map((x) => (x.id === e.new.id ? (e.new as Msg) : x))))
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload.user !== me) { setTyping(true); setTimeout(() => setTyping(false), 2000); }
      })
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [conversationId]);

  useEffect(() => end.current?.scrollIntoView({ behavior: "smooth" }), [msgs]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    await sb.from("messages").insert({ conversation_id: conversationId, sender_id: me, body });
  }

  return (
    <div className="flex h-[calc(100dvh-10rem)] flex-col rounded-lg border bg-card">
      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {msgs.map((m) => (
          <div key={m.id} className={cn("flex", m.sender_id === me ? "justify-end" : "justify-start")}>
            <p className={cn("max-w-[75%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm",
              m.sender_id === me ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-muted")}>
              {m.body}
              {m.sender_id === me && (m.read_at ? <CheckCheck className="ml-1 inline h-3.5 w-3.5 text-accent" /> : <Check className="ml-1 inline h-3.5 w-3.5 opacity-70" />)}
            </p>
          </div>
        ))}
        {typing && <p className="text-xs text-muted-foreground">Sedang mengetik…</p>}
        <div ref={end} />
      </div>
      {OUTSIDE.test(text) && (
        <p className="flex items-center gap-2 border-t bg-accent/15 px-4 py-2 text-xs">
          <ShieldAlert className="h-4 w-4" /> Demi keamanan, transaksi sebaiknya dilakukan melalui CocoaLink.
        </p>
      )}
      <form onSubmit={send} className="flex gap-2 border-t p-3">
        <input value={text} maxLength={2000} placeholder="Tulis pesan"
          onChange={(e) => { setText(e.target.value); sb.channel(`chat:${conversationId}`).send({ type: "broadcast", event: "typing", payload: { user: me } }); }}
          className="flex-1 rounded-md border bg-background px-3 py-2 text-sm" />
        <button aria-label="Kirim" className="rounded-md bg-primary px-4 text-primary-foreground"><Send className="h-4 w-4" /></button>
      </form>
    </div>
  );
}
