import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { ChatRoom } from "@/components/chat-room";

export default async function ChatPage({ params }: { params: { id: string } }) {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/masuk");
  const { data: msgs } = await sb.from("messages").select("id,sender_id,body,read_at,created_at")
    .eq("conversation_id", params.id).order("created_at").limit(200);
  return <div className="mx-auto max-w-3xl px-4 py-8"><ChatRoom conversationId={params.id} me={user.id} initial={msgs ?? []} /></div>;
}
