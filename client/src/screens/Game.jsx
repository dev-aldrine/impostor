import { useEffect, useState } from 'react';
import Card from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import ChatBox from '../components/ChatBox.jsx';
import PlayerList from '../components/PlayerList.jsx';
import { socket } from '../socket.js';

export default function Game({ room, playerId }) {
  const isHost = playerId === room.hostId;
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [cooldownReadyAt, setCooldownReadyAt] = useState(0);

  useEffect(() => {
    if (!room.chatEndsAt) return;
    const tick = () => {
      const left = Math.max(0, Math.round((room.chatEndsAt - Date.now()) / 1000));
      setSecondsLeft(left);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [room.chatEndsAt]);

  function send(text) {
    socket.emit('chat:send', { text }, (res) => {
      if (res?.retryAt) setCooldownReadyAt(res.retryAt);
    });
  }

  function callVote() {
    socket.emit('room:callVote', { code: room.code });
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-2xl p-6 flex flex-col" style={{ minHeight: '70vh' }}>
        <div className="flex items-center justify-between mb-4 bg-white border-[3px] border-ink rounded-md p-3 shadow-sm">
          <PlayerList players={room.players} hostId={room.hostId} />
          {secondsLeft !== null && (
            <span className="font-black text-2xl bg-mint border-[3px] border-ink rounded-full px-4 py-1 shadow-sm shrink-0 ml-3">
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
            </span>
          )}
        </div>

        <div className="flex-1">
          <ChatBox
            messages={room.messages}
            onSend={send}
            myPlayerId={playerId}
            cooldownReadyAt={cooldownReadyAt}
          />
        </div>

        {isHost && (
          <Button variant="accent" className="mt-4 self-end" onClick={callVote}>
            Call Vote Now
          </Button>
        )}
      </Card>
    </div>
  );
}
