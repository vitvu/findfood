"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { askChat, type ChatSuggestion } from "@/components/data";
import { formatDistance } from "@/components/format";
import { StarIcon } from "@/components/icons";
import { Bot, SendHorizontal } from "lucide-react";

interface Msg { role: "user" | "assistant"; content: string; suggestions?: ChatSuggestion[]; relaxed?: boolean }

const QUICK = ["Còn 25k, 4 đứa, cần chỗ ngồi học", "Dưới 30k, ăn nhanh 15 phút", "Quán có wifi, ổ cắm gần trường"];

export default function ChatPage() {
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "assistant", content: "Chào bạn! Cho mình biết ngân sách, số người, thời gian hoặc nhu cầu (ngồi học, wifi…), mình gợi ý 2–3 quán quanh trường." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    const history = msgs.slice(1).map(({ role, content }) => ({ role, content }));
    setMsgs((m) => [...m, { role: "user", content: message }]);
    setInput("");
    setBusy(true);
    try {
      const res = await askChat(message, history);
      setMsgs((m) => [...m, { role: "assistant", content: res.reply, suggestions: res.suggestions, relaxed: res.relaxed }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "assistant", content: `Xin lỗi, chatbot đang lỗi: ${(e as Error).message}` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex h-dvh max-w-3xl flex-col px-4 pb-4 pt-24">
      <div className="animate-fade-up glass flex min-h-0 flex-1 flex-col rounded-panel">
        <div className="border-b border-line px-6 py-4">
          <h1 className="flex items-center gap-2 text-section font-bold"><span className="grid size-8 place-items-center rounded-full bg-primary-soft text-primary"><Bot className="size-5" /></span>Hôm nay ăn gì?</h1>
          <p className="text-caption text-secondary">Chỉ gợi ý quán có trong dữ liệu findfood, kèm giá thực tế.</p>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5" data-testid="chat-log">
          {msgs.map((m, i) => (
            <div key={i} className={`animate-fade-up flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] ${m.role === "user" ? "rounded-3xl rounded-br-md bg-primary px-4 py-2.5 text-white" : ""}`}>
                {m.role === "assistant" ? (
                  <div className="space-y-3">
                    <div className="rounded-3xl rounded-bl-md bg-white/90 px-4 py-2.5 text-body ring-1 ring-line" data-testid="bot-reply">{m.content}</div>
                    {m.relaxed && <p className="text-caption text-secondary">Không có quán khớp hết điều kiện, mình đã nới bớt.</p>}
                    {!!m.suggestions?.length && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {m.suggestions.map((s) => (
                          <Link key={s.restaurant_id} href={`/restaurants/${s.restaurant_id}`} data-testid="chat-suggestion"
                            className="animate-pop rounded-card bg-white/90 p-3 ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-primary/40">
                            <div className="text-body font-semibold">{s.name}</div>
                            <div className="text-caption">
                              <span className={s.avg_price_paid == null ? "text-tertiary" : "font-semibold text-primary"}>{s.price_text}</span>
                              <span className="text-secondary"> · {formatDistance(s.distance_m)}</span>
                              {s.student_rating != null && <span className="inline-flex items-center gap-0.5 text-success"> · <StarIcon className="size-3" />{s.student_rating} SV</span>}
                            </div>
                            <p className="mt-1 text-caption text-secondary">{s.reason}</p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <span className="text-body">{m.content}</span>
                )}
              </div>
            </div>
          ))}
          {busy && (
            <div className="animate-fade-in flex w-16 gap-1 rounded-3xl bg-white/90 px-4 py-3.5 ring-1 ring-line" aria-label="Đang trả lời">
              {[0, 1, 2].map((d) => <span key={d} className="size-1.5 animate-bounce rounded-full bg-tertiary" style={{ animationDelay: `${d * 120}ms` }} />)}
            </div>
          )}
          <div ref={end} />
        </div>
        <div className="space-y-2 border-t border-line p-4">
          <div className="flex flex-wrap gap-1.5">
            {QUICK.map((qk) => (
              <button key={qk} type="button" onClick={() => send(qk)} disabled={busy}
                className="rounded-full bg-white/70 px-3 py-1.5 text-caption text-secondary ring-1 ring-line hover:text-label">{qk}</button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
            <input data-testid="chat-input" value={input} onChange={(e) => setInput(e.target.value)} maxLength={500}
              placeholder="vd: Còn 30k, nghỉ trưa 20 phút…"
              className="flex-1 rounded-full bg-white/90 px-5 py-3 text-body outline-none ring-1 ring-line focus:ring-primary/50" />
            <button type="submit" disabled={busy || !input.trim()} data-testid="chat-send"
              className="rounded-full bg-primary px-6 text-body font-semibold text-white hover:bg-primary-strong disabled:opacity-50" aria-label="Gửi"><SendHorizontal className="size-5" /></button>
          </form>
        </div>
      </div>
    </main>
  );
}
