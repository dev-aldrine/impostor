import { useState } from 'react';
import Card from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import PlayerList from '../components/PlayerList.jsx';
import { socket } from '../socket.js';

const MIN_PLAYERS = 3;

const DURATION_MIN_MIN = 1;
const DURATION_MIN_MAX = 10;
const COOLDOWN_SEC_MIN = 2;
const COOLDOWN_SEC_MAX = 30;

export default function Lobby({ room, playerId }) {
  const isHost = playerId === room.hostId;
  const canStart = room.players.length >= MIN_PLAYERS;

  const [durationMin, setDurationMin] = useState(4);
  const [cooldownSec, setCooldownSec] = useState(5);

  function start() {
    socket.emit('room:start', {
      code: room.code,
      chatDurationMs: durationMin * 60 * 1000,
      messageCooldownMs: cooldownSec * 1000,
    });
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-lg p-8">
        <p className="font-bold uppercase text-sm text-ink/60 mb-1">Room code</p>
        <div className="flex items-center gap-3 mb-6">
          <span className="text-5xl font-black tracking-widest bg-yolk border-[3px] border-ink rounded-md px-4 py-2 shadow-md">
            {room.code}
          </span>
        </div>

        <p className="font-bold uppercase text-sm text-ink/60 mb-2">Players ({room.players.length})</p>
        <PlayerList players={room.players} hostId={room.hostId} showHost />

        {isHost && (
          <div className="mt-8 border-t-[3px] border-ink pt-6 space-y-5">
            <p className="font-bold uppercase text-sm text-ink/60">Game settings</p>

            <div>
              <div className="flex justify-between font-bold text-sm mb-1">
                <span>Game duration</span>
                <span>{durationMin} min</span>
              </div>
              <input
                type="range"
                min={DURATION_MIN_MIN}
                max={DURATION_MIN_MAX}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="w-full accent-yolk"
              />
            </div>

            <div>
              <div className="flex justify-between font-bold text-sm mb-1">
                <span>Time between messages</span>
                <span>{cooldownSec}s</span>
              </div>
              <input
                type="range"
                min={COOLDOWN_SEC_MIN}
                max={COOLDOWN_SEC_MAX}
                value={cooldownSec}
                onChange={(e) => setCooldownSec(Number(e.target.value))}
                className="w-full accent-mint"
              />
            </div>
          </div>
        )}

        <div className="mt-8">
          {isHost ? (
            <>
              <Button className="w-full" disabled={!canStart} onClick={start}>
                {canStart ? 'Start Game' : `Need ${MIN_PLAYERS - room.players.length} more player(s)`}
              </Button>
              <p className="text-xs text-ink/50 mt-2">
                A hidden AI player joins automatically when you start. Everyone gets a random nickname.
              </p>
            </>
          ) : (
            <p className="font-medium text-ink/70">Waiting for the host to start the game…</p>
          )}
        </div>
      </Card>
    </div>
  );
}
