import { useEffect, useRef } from 'react';
import Card from './Card.jsx';
import MessageBubble from './MessageBubble.jsx';

// Read-only chat pane used by both the spectator view and the host's own
// "watch both sides" view once a debate round reaches the merged/ended
// phases — neither can send messages here, they only observe.
export default function DebatePane({ title, messages }) {
  const bottomRef = useRef(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <Card className="flex-1 flex flex-col p-4" style={{ maxHeight: '70vh' }}>
      <p className="font-black text-lg mb-3">{title}</p>
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {messages.length === 0 && <p className="text-sm text-ink/40 italic">No messages yet.</p>}
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} isMine={false} />
        ))}
        <div ref={bottomRef} />
      </div>
    </Card>
  );
}
