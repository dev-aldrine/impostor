import Button from '../components/Button.jsx';
import ChatHistory from '../components/ChatHistory.jsx';
import FloatingWindow from '../components/FloatingWindow.jsx';
import { socket } from '../socket.js';

export default function Reveal({ room, playerId, result, impostorId }) {
  const isHost = playerId === room.hostId;

  function returnToLobby() {
    socket.emit('room:again', { code: room.code });
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <ChatHistory messages={room.messages} myPlayerId={playerId} impostorId={impostorId} wide />

      <FloatingWindow title="Round result">
        <p className="font-bold uppercase text-sm text-ink/60 mb-2">Voted out</p>
        <h2 className="text-4xl font-black mb-4">{result?.votedOutName}</h2>

        <div className={`border-[3px] border-ink rounded-md p-4 mb-4 font-bold text-lg ${result?.wasAI ? 'bg-mint' : 'bg-cherry'}`}>
          {result?.wasAI
            ? 'That was the AI — humans win!'
            : 'That was a human — the AI got away with it.'}
        </div>

        <div className="border-[3px] border-cherry rounded-md p-4 mb-6 bg-white">
          <p className="font-bold uppercase text-xs text-ink/60 mb-1">The AI was</p>
          <p className="text-2xl font-black">{result?.impostorName}</p>
        </div>

        {isHost ? (
          <Button className="w-full" onClick={returnToLobby}>Return to Lobby</Button>
        ) : (
          <p className="font-medium text-ink/70">Waiting for the host to return to the lobby…</p>
        )}
      </FloatingWindow>
    </div>
  );
}
