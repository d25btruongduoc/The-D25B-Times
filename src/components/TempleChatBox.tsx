import { FormEvent, useEffect, useRef, useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import type { DharmaNameTheme } from './TempleChibiCharacter';
import {
  fetchTempleServerChat,
  sendTempleChatMessage,
  subscribeFirestoreTempleChat,
  TEMPLE_CHAT_MAX_LENGTH,
  TEMPLE_CHAT_MAX_MESSAGES,
  type TempleChatMessage,
} from '../services/templeSyncService';

interface TempleChatBoxProps {
  serverId: string;
  serverName: string;
  clientId: string;
  dharmaName: string;
  nameTheme: DharmaNameTheme;
  syncTransportMode: 'pending' | 'firestore' | 'server' | 'offline';
}

function getChatNameClass(theme: DharmaNameTheme): string {
  switch (theme) {
    case 'green':
      return 'text-emerald-300';
    case 'navy':
      return 'text-sky-300';
    case 'brightYellow':
      return 'text-yellow-300';
    case 'rainbow':
      return 'bg-gradient-to-r from-amber-300 via-pink-300 to-cyan-300 bg-clip-text text-transparent';
    default:
      return 'text-amber-200';
  }
}

function formatShortTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function TempleChatBox({
  serverId,
  serverName,
  clientId,
  dharmaName,
  nameTheme,
  syncTransportMode,
}: TempleChatBoxProps) {
  const [messages, setMessages] = useState<TempleChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Subscribe strictly to the current server's compact chat room
  useEffect(() => {
    setMessages([]);
    setErrorText(null);
    if (syncTransportMode === 'pending') return;

    let active = true;
    let unsubFirestore: (() => void) | null = null;
    let pollTimer: number | null = null;

    if (syncTransportMode === 'firestore') {
      void subscribeFirestoreTempleChat({
        serverId,
        onMessages: (list) => {
          if (!active || !mountedRef.current) return;
          setMessages(list.slice(-TEMPLE_CHAT_MAX_MESSAGES));
        },
        onError: () => {
          if (!active || !mountedRef.current) return;
          // Silently fall back to Express fetch if Firestore rejects temporarily
          void fetchTempleServerChat(serverId).then((res) => {
            if (active && mountedRef.current && res) {
              setMessages(res.slice(-TEMPLE_CHAT_MAX_MESSAGES));
            }
          });
        },
      }).then((fn) => {
        if (!active) fn?.();
        else unsubFirestore = fn;
      });
    } else if (syncTransportMode === 'server') {
      let backoffMs = 6000;
      let stopped = false;
      const scheduleNext = (delayMs: number) => {
        if (stopped || !active || !mountedRef.current) return;
        pollTimer = window.setTimeout(() => {
          void pull();
        }, delayMs);
      };
      const pull = async () => {
        if (stopped || !active || !mountedRef.current) return;
        if (typeof document !== 'undefined' && document.hidden) {
          scheduleNext(10_000);
          return;
        }
        const res = await fetchTempleServerChat(serverId);
        if (stopped || !active || !mountedRef.current) return;
        if (!res) {
          backoffMs = Math.min(24_000, backoffMs * 2);
          scheduleNext(backoffMs);
          return;
        }
        backoffMs = 6000;
        setMessages(res.slice(-TEMPLE_CHAT_MAX_MESSAGES));
        scheduleNext(backoffMs);
      };
      void pull();
      return () => {
        stopped = true;
        active = false;
        unsubFirestore?.();
        if (pollTimer !== null) window.clearTimeout(pollTimer);
      };
    }

    return () => {
      active = false;
      unsubFirestore?.();
      if (pollTimer !== null) window.clearTimeout(pollTimer);
    };
  }, [serverId, syncTransportMode]);

  // Keep viewport scrolled to latest message inside the small chat container
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    setSending(true);
    setErrorText(null);
    const activeName = dharmaName.trim().slice(0, 42) || 'Khách Vãng Lai';

    try {
      const result = await sendTempleChatMessage({
        serverId,
        senderId: clientId,
        senderName: activeName,
        nameTheme,
        text,
      });
      if (!mountedRef.current) return;

      if (result.messages) {
        setMessages(result.messages.slice(-TEMPLE_CHAT_MAX_MESSAGES));
      } else if (result.message) {
        setMessages((prev) => [...prev, result.message!].slice(-TEMPLE_CHAT_MAX_MESSAGES));
      }
      setDraft('');
    } catch {
      if (!mountedRef.current) return;
      setErrorText('Chưa gửi được tin nhắn. Vui lòng thử lại.');
    } finally {
      if (mountedRef.current) setSending(false);
    }
  };

  return (
    <div className="w-full max-w-[540px] rounded-xl border border-amber-400/30 bg-[#140C10]/95 overflow-hidden shadow-lg">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-amber-400/20 bg-[#1D0F12]">
        <div className="flex items-center gap-1.5 min-w-0">
          <MessageCircle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="text-xs font-bold text-amber-200 truncate">
            Trò chuyện · {serverName}
          </span>
        </div>
        <span className="text-[10px] font-mono text-amber-300/75 tabular-nums shrink-0">
          {messages.length}/{TEMPLE_CHAT_MAX_MESSAGES}
        </span>
      </div>

      {/* Bounded Message Viewport (max 12 latest messages) */}
      <div
        ref={listRef}
        className="h-[188px] overflow-y-auto px-3 py-2 space-y-1.5 scroll-smooth"
        aria-live="polite"
        aria-label={`Khung trò chuyện ${serverName}`}
      >
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center px-4">
            <p className="text-[11px] text-slate-400">
              Chưa có lời nhắn nào tại {serverName}. Gửi lời chào đầu tiên bằng pháp danh{' '}
              <strong className="text-amber-200">{dharmaName}</strong> nhé!
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf = msg.senderId === clientId;
            return (
              <div
                key={msg.id}
                className={`rounded-lg px-2.5 py-1.5 text-xs leading-relaxed border ${
                  isSelf
                    ? 'bg-amber-500/12 border-amber-400/30'
                    : 'bg-white/[0.03] border-white/[0.06]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className={`font-bold text-[11px] truncate ${getChatNameClass(msg.nameTheme)}`}
                  >
                    {msg.senderName}
                    {isSelf ? (
                      <span className="ml-1 text-[9px] font-normal text-amber-200/70">(bạn)</span>
                    ) : null}
                  </span>
                  <span className="text-[9px] font-mono text-slate-500 tabular-nums shrink-0">
                    {formatShortTime(msg.createdAtMs)}
                  </span>
                </div>
                <p className="text-slate-100 break-words whitespace-pre-wrap mt-0.5">{msg.text}</p>
              </div>
            );
          })
        )}
      </div>

      {errorText && (
        <p className="px-3 pb-1 text-[10px] text-rose-300">{errorText}</p>
      )}

      {/* Compact Composer (accessible to both signed-in and guest visitors) */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex items-center gap-2 px-2.5 py-2 border-t border-amber-400/20 bg-[#1A0D10]"
      >
        <input
          type="text"
          value={draft}
          maxLength={TEMPLE_CHAT_MAX_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Nhắn với pháp danh "${dharmaName}"...`}
          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#0E070A] border border-amber-400/25 focus:border-amber-300 focus:outline-none text-xs text-slate-100 placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          title="Gửi tin nhắn"
          className="h-8 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-bold text-xs flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
        >
          <Send className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Gửi</span>
        </button>
      </form>
    </div>
  );
}
