import { useState } from 'react';
import Card from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import { socket } from '../socket.js';

const PREP_MIN_MIN = 1;
const PREP_MIN_MAX = 15;
const DEBATE_MIN_MIN = 1;
const DEBATE_MIN_MAX = 15;
const COOLDOWN_SEC_MIN = 2;
const COOLDOWN_SEC_MAX = 30;

const sideChipColor = { A: 'bg-mint', B: 'bg-cherry' };

function SideColumn({ label, players, mySide, sideKey, onPick, isHost }) {
  return (
    <div className="flex-1 border-[3px] border-ink rounded-md p-4 bg-white">
      <p className="font-black text-lg mb-2">{label}</p>
      <div className="flex flex-wrap gap-2 mb-3 min-h-[2rem]">
        {players.map((p) => (
          <span
            key={p.id}
            className={`border-[3px] border-ink rounded-full px-3 py-1 text-sm font-bold ${sideChipColor[sideKey]}`}
          >
            {p.name}
          </span>
        ))}
      </div>
      {!isHost && (
        <Button
          variant={mySide === sideKey ? 'accent' : 'secondary'}
          className="w-full"
          onClick={() => onPick(sideKey)}
        >
          {mySide === sideKey ? 'Picked' : 'Pick this side'}
        </Button>
      )}
    </div>
  );
}

export default function DebateLobby({ room, playerId }) {
  const isHost = playerId === room.hostId;
  const debate = room.debate;

  const mySide = debate.sides.A.players.some((p) => p.id === playerId)
    ? 'A'
    : debate.sides.B.players.some((p) => p.id === playerId)
    ? 'B'
    : null;

  const [prepMin, setPrepMin] = useState(5);
  const [debateMin, setDebateMin] = useState(5);
  const [cooldownSec, setCooldownSec] = useState(5);
  const [error, setError] = useState('');

  function pickSide(side) {
    socket.emit('debate:pickSide', { code: room.code, side });
  }

  function start() {
    setError('');
    socket.emit(
      'debate:start',
      {
        code: room.code,
        prepDurationMs: prepMin * 60 * 1000,
        debateDurationMs: debateMin * 60 * 1000,
        messageCooldownMs: cooldownSec * 1000,
      },
      (res) => {
        if (!res.ok) setError(res.error);
      }
    );
  }

  const canStart = debate.sides.A.players.length > 0 && debate.sides.B.players.length > 0;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-2xl p-8">
        <p className="font-bold uppercase text-sm text-ink/60 mb-1">Room code</p>
        <span className="text-4xl font-black tracking-widest bg-yolk border-[3px] border-ink rounded-md px-4 py-2 shadow-md inline-block mb-6">
          {room.code}
        </span>

        <div className="flex gap-4 mb-6">
          <SideColumn
            label={debate.sides.A.label}
            players={debate.sides.A.players}
            mySide={mySide}
            sideKey="A"
            onPick={pickSide}
            isHost={isHost}
          />
          <SideColumn
            label={debate.sides.B.label}
            players={debate.sides.B.players}
            mySide={mySide}
            sideKey="B"
            onPick={pickSide}
            isHost={isHost}
          />
        </div>

        {isHost && (
          <div className="border-t-[3px] border-ink pt-6 space-y-5">
            <p className="font-bold uppercase text-sm text-ink/60">Game settings</p>

            <div>
              <div className="flex justify-between font-bold text-sm mb-1">
                <span>Prep time (per-side chat)</span>
                <span>{prepMin} min</span>
              </div>
              <input
                type="range"
                min={PREP_MIN_MIN}
                max={PREP_MIN_MAX}
                value={prepMin}
                onChange={(e) => setPrepMin(Number(e.target.value))}
                className="w-full accent-mint"
              />
            </div>

            <div>
              <div className="flex justify-between font-bold text-sm mb-1">
                <span>Debate time (merged chat)</span>
                <span>{debateMin} min</span>
              </div>
              <input
                type="range"
                min={DEBATE_MIN_MIN}
                max={DEBATE_MIN_MAX}
                value={debateMin}
                onChange={(e) => setDebateMin(Number(e.target.value))}
                className="w-full accent-grape"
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
                className="w-full accent-yolk"
              />
            </div>

            {error && <p className="text-cherry font-bold text-sm">{error}</p>}

            <Button className="w-full" disabled={!canStart} onClick={start}>
              {canStart ? 'Start Debate' : 'Both sides need at least one player'}
            </Button>
          </div>
        )}

        {!isHost && (
          <p className="font-medium text-ink/70 text-center mt-4">
            Pick a side, then wait for the host to start.
          </p>
        )}
      </Card>
    </div>
  );
}
