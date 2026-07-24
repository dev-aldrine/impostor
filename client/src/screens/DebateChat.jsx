import { useEffect, useState } from 'react';
import Card from '../components/Card.jsx';
import ChatBox from '../components/ChatBox.jsx';

export default function DebateChat({ room, playerId, debateMessages, cooldownReadyAt, onSend }) {
  const debate = room.debate;
  const [secondsLeft, setSecondsLeft] = useState(null);

  useEffect(() => {
    if (!debate.debateEndsAt) return;
    const tick = () => setSecondsLeft(Math.max(0, Math.round((debate.debateEndsAt - Date.now()) / 1000)));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [debate.debateEndsAt]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-2xl p-6 flex flex-col" style={{ minHeight: '70vh' }}>
        <div className="flex items-center justify-between mb-4 bg-white border-[3px] border-ink rounded-md p-3 shadow-sm">
          <div className="flex gap-2">
            <span className="border-[3px] border-ink rounded-full px-3 py-1 text-xs font-bold bg-mint">
              {debate.sides.A.label}
            </span>
            <span className="font-black text-ink/40">vs</span>
            <span className="border-[3px] border-ink rounded-full px-3 py-1 text-xs font-bold bg-cherry">
              {debate.sides.B.label}
            </span>
          </div>
          {secondsLeft !== null && (
            <span className="font-black text-2xl bg-yolk border-[3px] border-ink rounded-full px-4 py-1 shadow-sm shrink-0 ml-3">
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
            </span>
          )}
        </div>

        <p className="text-sm text-ink/60 mb-3">Both sides are here now — make your case.</p>

        <div className="flex-1">
          <ChatBox messages={debateMessages} onSend={onSend} myPlayerId={playerId} cooldownReadyAt={cooldownReadyAt} />
        </div>
      </Card>
    </div>
  );
}
