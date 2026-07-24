import { useEffect, useState } from 'react';
import DebatePane from '../components/DebatePane.jsx';
import { socket } from '../socket.js';

export default function SpectatorView({ initialState, initialPrepMessages }) {
  const [room, setRoom] = useState(initialState);
  const [prepMessages, setPrepMessages] = useState(initialPrepMessages);
  const [debateMessages, setDebateMessages] = useState(initialState?.debate?.debateMessages ?? []);

  useEffect(() => {
    function onState(state) {
      setRoom(state);
    }
    function onPrepA(message) {
      setPrepMessages((prev) => ({ ...prev, A: [...prev.A, message] }));
    }
    function onPrepB(message) {
      setPrepMessages((prev) => ({ ...prev, B: [...prev.B, message] }));
    }
    function onChatMessage(message) {
      setDebateMessages((prev) => [...prev, message]);
    }
    socket.on('room:state', onState);
    socket.on('debate:prepMessage:A', onPrepA);
    socket.on('debate:prepMessage:B', onPrepB);
    socket.on('debate:chatMessage', onChatMessage);
    return () => {
      socket.off('room:state', onState);
      socket.off('debate:prepMessage:A', onPrepA);
      socket.off('debate:prepMessage:B', onPrepB);
      socket.off('debate:chatMessage', onChatMessage);
    };
  }, []);

  if (!room) return null;
  const debate = room.debate;
  const phase = debate.phase;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-5xl">
        <p className="font-black uppercase text-sm text-ink/60 mb-3 text-center">
          Spectating — {room.code} ({phase})
        </p>

        {(phase === 'picking' || phase === 'prep') && (
          <div className="flex gap-4">
            <DebatePane title={debate.sides.A.label} messages={prepMessages.A} />
            <DebatePane title={debate.sides.B.label} messages={prepMessages.B} />
          </div>
        )}

        {(phase === 'debate' || phase === 'ended') && (
          <DebatePane title={`${debate.sides.A.label} vs ${debate.sides.B.label}`} messages={debateMessages} />
        )}
      </div>
    </div>
  );
}
