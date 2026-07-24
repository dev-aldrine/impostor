import { useState } from 'react';
import Card from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import { socket } from '../socket.js';

export default function Landing({ onEnter }) {
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function joinRoom() {
    if (!name.trim()) return setError('Enter a name first.');
    if (!joinCode.trim()) return setError('Enter a room code.');
    setBusy(true);
    setError('');
    socket.emit('room:join', { code: joinCode, name }, (res) => {
      setBusy(false);
      if (!res.ok) return setError(res.error);
      onEnter({ code: res.code, playerId: res.playerId, name });
    });
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-md p-8">
        <h1 className="text-4xl font-black mb-1">Impostor</h1>
        <p className="font-medium text-ink/70 mb-6">Social deduction and debate - SEMINAR IT180L.</p>

        <label className="block font-bold mb-1 text-sm uppercase">Your name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={24}
          placeholder="your actual nickname bro"
          className="w-full border-[3px] border-ink rounded-md px-4 py-2 mb-4 font-medium shadow-sm focus:outline-none"
        />

        <label className="block font-bold mb-1 text-sm uppercase">Room code</label>
        <input
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          maxLength={5}
          placeholder="ROOM CODE"
          className="w-full border-[3px] border-ink rounded-md px-4 py-2 mb-4 font-mono font-bold tracking-widest uppercase shadow-sm focus:outline-none"
        />

        {error && <p className="text-cherry font-bold text-sm mb-3">{error}</p>}

        <Button className="w-full" disabled={busy} onClick={joinRoom}>
          Join Room
        </Button>
      </Card>
    </div>
  );
}
