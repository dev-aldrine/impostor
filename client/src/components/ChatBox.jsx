import { useEffect, useRef, useState } from 'react';
import MessageBubble from './MessageBubble.jsx';

const MAX_CHARS = 50;

function CharRing({ used, max }) {
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(1, used / max);
  const offset = circumference * (1 - ratio);
  const danger = used >= max;

  return (
    <svg width="34" height="34" viewBox="0 0 34 34" className="shrink-0">
      <circle cx="17" cy="17" r={radius} fill="none" stroke="#0A0A0A" strokeOpacity="0.15" strokeWidth="4" />
      <circle
        cx="17"
        cy="17"
        r={radius}
        fill="none"
        stroke={danger ? '#FF5A5F' : '#0A0A0A'}
        strokeWidth="4"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 17 17)"
      />
    </svg>
  );
}

export default function ChatBox({ messages, onSend, disabled, myPlayerId, cooldownReadyAt }) {
  const [text, setText] = useState('');
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!cooldownReadyAt) return setCooldownLeft(0);
    const tick = () => setCooldownLeft(Math.max(0, Math.ceil((cooldownReadyAt - Date.now()) / 1000)));
    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [cooldownReadyAt]);

  const onCooldown = cooldownLeft > 0;

  function submit(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled || onCooldown) return;
    onSend(trimmed);
    setText('');
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[300px] max-h-[50vh]">
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} isMine={m.playerId === myPlayerId} />
        ))}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={submit} className="flex items-center gap-2 mt-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX_CHARS))}
          disabled={disabled || onCooldown}
          placeholder={disabled ? 'chat is closed' : onCooldown ? `wait ${cooldownLeft}s…` : 'say something…'}
          maxLength={MAX_CHARS}
          className="flex-1 border-[3px] border-ink rounded-full px-4 py-2 font-medium shadow-sm focus:outline-none disabled:opacity-40"
        />
        <CharRing used={text.length} max={MAX_CHARS} />
        <button
          type="submit"
          disabled={disabled || onCooldown || !text.trim()}
          className="
            bg-yolk border-[3px] border-ink rounded-full px-5 py-2 font-bold text-ink
            shadow-md transition-all duration-100
            hover:shadow-hover hover:-translate-y-0.5
            active:shadow-none active:translate-x-[4px] active:translate-y-[4px]
            disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-md disabled:translate-x-0 disabled:translate-y-0
          "
        >
          Send
        </button>
      </form>
    </div>
  );
}
