import { useEffect, useState } from 'react';
import Card from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import ChatBox from '../components/ChatBox.jsx';
import { socket } from '../socket.js';

export default function DebatePrep({ room, playerId, prepMessages, cooldownReadyAt, onSend }) {
  const debate = room.debate;
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [readyClicked, setReadyClicked] = useState(false);

  const mySide = debate.sides.A.players.some((p) => p.id === playerId)
    ? 'A'
    : debate.sides.B.players.some((p) => p.id === playerId)
    ? 'B'
    : null;

  const sideInfo = mySide ? debate.sides[mySide] : null;

  useEffect(() => {
    if (!debate.prepEndsAt) return;
    const tick = () => setSecondsLeft(Math.max(0, Math.round((debate.prepEndsAt - Date.now()) / 1000)));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [debate.prepEndsAt]);

  function markReady() {
    socket.emit('debate:ready', {}, (res) => {
      if (res?.ok) setReadyClicked(true);
    });
  }

  if (!mySide) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="w-full max-w-md p-8 text-center">
          <p className="font-bold text-ink/70">You didn't pick a side before the round started — you're sitting this one out.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-2xl p-6 flex flex-col" style={{ minHeight: '70vh' }}>
        <div className="flex items-center justify-between mb-4 bg-white border-[3px] border-ink rounded-md p-3 shadow-sm">
          <div>
            <p className="font-bold uppercase text-xs text-ink/60">Preparing for</p>
            <p className="font-black text-lg">{sideInfo.label}</p>
          </div>
          {secondsLeft !== null && (
            <span className="font-black text-2xl bg-mint border-[3px] border-ink rounded-full px-4 py-1 shadow-sm shrink-0">
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
            </span>
          )}
        </div>

        <p className="text-sm text-ink/60 mb-3">
          Only your side sees this chat. Collaborate on your arguments before the debate starts.
        </p>

        <div className="flex-1">
          <ChatBox messages={prepMessages} onSend={onSend} myPlayerId={playerId} cooldownReadyAt={cooldownReadyAt} />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm font-bold text-ink/60">
            {sideInfo.readyCount} / {sideInfo.readyNeeded} ready to debate
          </p>
          <Button variant="mint" disabled={readyClicked} onClick={markReady}>
            {readyClicked ? 'Ready ✓' : "We're ready"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
