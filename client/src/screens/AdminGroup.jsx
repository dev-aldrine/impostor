import { useState } from 'react';
import Card from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import { socket } from '../socket.js';

// Reachable only by typing /admin-group directly — never linked from the
// regular join-only Landing page. Hosts create rooms and admins spectate
// debate rooms from here.
export default function AdminGroup({ onEnter, onSpectate }) {
  const [name, setName] = useState('');
  const [mode, setMode] = useState('create'); // create | spectate
  const [gameMode, setGameMode] = useState('impostor'); // impostor | debate
  const [sideALabel, setSideALabel] = useState('');
  const [sideBLabel, setSideBLabel] = useState('');
  const [spectatorPassword, setSpectatorPassword] = useState('');
  const [spectateCode, setSpectateCode] = useState('');
  const [spectatePassword, setSpectatePassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function createRoom() {
    if (!name.trim()) return setError('Enter a name first.');
    if (gameMode === 'debate') {
      if (!sideALabel.trim() || !sideBLabel.trim()) return setError('Set both side labels.');
      if (!spectatorPassword.trim()) return setError('Set a spectator password.');
    }
    setBusy(true);
    setError('');
    socket.emit(
      'room:create',
      { name, gameMode, sideALabel, sideBLabel, spectatorPassword },
      (res) => {
        setBusy(false);
        if (!res.ok) return setError(res.error);
        onEnter({ code: res.code, playerId: res.playerId, name, gameMode: res.gameMode });
      }
    );
  }

  function spectate() {
    if (!spectateCode.trim()) return setError('Enter a room code.');
    if (!spectatePassword.trim()) return setError('Enter the spectator password.');
    setBusy(true);
    setError('');
    socket.emit('debate:spectate', { code: spectateCode, password: spectatePassword }, (res) => {
      setBusy(false);
      if (!res.ok) return setError(res.error);
      onSpectate({ code: res.code, state: res.state, prepMessages: res.prepMessages });
    });
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-md p-8">
        <h1 className="text-4xl font-black mb-1">Admin</h1>
        <p className="font-medium text-ink/70 mb-6">Create rooms or spectate as an admin.</p>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setMode('create')}
            className={`flex-1 border-[3px] border-ink rounded-full py-2 font-bold text-sm ${mode === 'create' ? 'bg-yolk' : 'bg-white'}`}
          >
            Create Room
          </button>
          <button
            onClick={() => setMode('spectate')}
            className={`flex-1 border-[3px] border-ink rounded-full py-2 font-bold text-sm ${mode === 'spectate' ? 'bg-grape' : 'bg-white'}`}
          >
            Spectate
          </button>
        </div>

        {mode === 'create' && (
          <>
            <label className="block font-bold mb-1 text-sm uppercase">Your name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={24}
              placeholder="e.g. Sam"
              className="w-full border-[3px] border-ink rounded-md px-4 py-2 mb-4 font-medium shadow-sm focus:outline-none"
            />

            <label className="block font-bold mb-1 text-sm uppercase">Game mode</label>
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setGameMode('impostor')}
                className={`flex-1 border-[3px] border-ink rounded-md py-2 font-bold text-sm ${gameMode === 'impostor' ? 'bg-cherry' : 'bg-white'}`}
              >
                Impostor
              </button>
              <button
                onClick={() => setGameMode('debate')}
                className={`flex-1 border-[3px] border-ink rounded-md py-2 font-bold text-sm ${gameMode === 'debate' ? 'bg-grape' : 'bg-white'}`}
              >
                Debate
              </button>
            </div>

            {gameMode === 'debate' && (
              <div className="space-y-3 mb-4 border-t-[3px] border-ink pt-4">
                <div>
                  <label className="block font-bold mb-1 text-xs uppercase">Side A label</label>
                  <input
                    value={sideALabel}
                    onChange={(e) => setSideALabel(e.target.value)}
                    maxLength={40}
                    placeholder="e.g. Blue is better"
                    className="w-full border-[3px] border-ink rounded-md px-3 py-2 font-medium shadow-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-xs uppercase">Side B label</label>
                  <input
                    value={sideBLabel}
                    onChange={(e) => setSideBLabel(e.target.value)}
                    maxLength={40}
                    placeholder="e.g. Red is better"
                    className="w-full border-[3px] border-ink rounded-md px-3 py-2 font-medium shadow-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-xs uppercase">Spectator password</label>
                  <input
                    value={spectatorPassword}
                    onChange={(e) => setSpectatorPassword(e.target.value)}
                    maxLength={40}
                    placeholder="only share with admins"
                    className="w-full border-[3px] border-ink rounded-md px-3 py-2 font-medium shadow-sm focus:outline-none"
                  />
                </div>
              </div>
            )}
          </>
        )}

        {mode === 'spectate' && (
          <div className="space-y-3 mb-4">
            <input
              value={spectateCode}
              onChange={(e) => setSpectateCode(e.target.value.toUpperCase())}
              maxLength={5}
              placeholder="ROOM CODE"
              className="w-full border-[3px] border-ink rounded-md px-4 py-2 font-mono font-bold tracking-widest uppercase shadow-sm focus:outline-none"
            />
            <input
              type="password"
              value={spectatePassword}
              onChange={(e) => setSpectatePassword(e.target.value)}
              maxLength={40}
              placeholder="spectator password"
              className="w-full border-[3px] border-ink rounded-md px-4 py-2 font-medium shadow-sm focus:outline-none"
            />
          </div>
        )}

        {error && <p className="text-cherry font-bold text-sm mb-3">{error}</p>}

        <Button className="w-full" disabled={busy} onClick={mode === 'create' ? createRoom : spectate}>
          {mode === 'create' ? 'Create Room' : 'Spectate'}
        </Button>
      </Card>
    </div>
  );
}
