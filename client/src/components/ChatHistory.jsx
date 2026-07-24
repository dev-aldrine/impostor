import { useEffect, useRef } from 'react';
import Card from './Card.jsx';
import MessageBubble from './MessageBubble.jsx';

// Persistent chat log shown alongside the game on desktop. Keeps every
// message for the whole round (lobby -> chat -> vote -> reveal) so players
// can scroll back through the discussion while voting or after the reveal.
// It only empties when the server resets messages on room:again.
export default function ChatHistory({ messages, myPlayerId, impostorId, wide = false }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const widthClasses = wide ? 'flex w-full max-w-xl' : 'hidden lg:flex w-80';

  return (
    <Card className={`flex-col shrink-0 p-4 ${widthClasses}`} style={{ maxHeight: '80vh' }}>
      <p className="font-bold uppercase text-xs text-ink/60 mb-3">Chat history</p>
      <div className="flex-1 overflow-y-auto space-y-3 px-4">
        {messages.length === 0 && (
          <p className="text-sm text-ink/40 italic">No messages yet.</p>
        )}
        {messages.map((m) => (
          <MessageBubble
            key={m.id}
            message={m}
            isMine={m.playerId === myPlayerId}
            isImpostor={impostorId != null && m.playerId === impostorId}
          />
        ))}
        <div ref={bottomRef} />
      </div>
    </Card>
  );
}
