import { useEffect, useState } from 'react';
import { socket } from './socket.js';
import Landing from './screens/Landing.jsx';
import AdminGroup from './screens/AdminGroup.jsx';
import Lobby from './screens/Lobby.jsx';
import Game from './screens/Game.jsx';
import Vote from './screens/Vote.jsx';
import Reveal from './screens/Reveal.jsx';
import DebateLobby from './screens/DebateLobby.jsx';
import DebatePrep from './screens/DebatePrep.jsx';
import DebateChat from './screens/DebateChat.jsx';
import DebateEnded from './screens/DebateEnded.jsx';
import SpectatorView from './screens/SpectatorView.jsx';
import DebatePane from './components/DebatePane.jsx';

export default function App() {
  const [session, setSession] = useState(null); // { code, playerId, name, gameMode }
  const [spectating, setSpectating] = useState(null); // { state, prepMessages }
  const [room, setRoom] = useState(null);
  const [revealResult, setRevealResult] = useState(null);
  const [prepMessages, setPrepMessages] = useState({ A: [], B: [] });
  const [debateMessages, setDebateMessages] = useState([]);
  const [cooldownReadyAt, setCooldownReadyAt] = useState(0);

  useEffect(() => {
    function onState(state) {
      setRoom(state);
    }
    function onReveal(result) {
      setRevealResult(result);
    }
    function onChatMessage(message) {
      setRoom((prev) => (prev ? { ...prev, messages: [...prev.messages, message] } : prev));
    }
    function onVoteUpdate({ voteCount }) {
      setRoom((prev) => (prev ? { ...prev, voteCount } : prev));
    }
    function onPrepA(message) {
      setPrepMessages((prev) => ({ ...prev, A: [...prev.A, message] }));
    }
    function onPrepB(message) {
      setPrepMessages((prev) => ({ ...prev, B: [...prev.B, message] }));
    }
    function onDebateChatMessage(message) {
      setDebateMessages((prev) => [...prev, message]);
    }
    function onDebatePhase({ phase }) {
      if (phase === 'prep') setPrepMessages({ A: [], B: [] });
      if (phase === 'debate') setDebateMessages([]);
    }
    socket.on('room:state', onState);
    socket.on('phase:reveal', onReveal);
    socket.on('chat:message', onChatMessage);
    socket.on('vote:update', onVoteUpdate);
    socket.on('debate:prepMessage:A', onPrepA);
    socket.on('debate:prepMessage:B', onPrepB);
    socket.on('debate:chatMessage', onDebateChatMessage);
    socket.on('debate:phase', onDebatePhase);
    return () => {
      socket.off('room:state', onState);
      socket.off('phase:reveal', onReveal);
      socket.off('chat:message', onChatMessage);
      socket.off('vote:update', onVoteUpdate);
      socket.off('debate:prepMessage:A', onPrepA);
      socket.off('debate:prepMessage:B', onPrepB);
      socket.off('debate:chatMessage', onDebateChatMessage);
      socket.off('debate:phase', onDebatePhase);
    };
  }, []);

  if (spectating) {
    return <SpectatorView initialState={spectating.state} initialPrepMessages={spectating.prepMessages} />;
  }

  const isAdminRoute = window.location.pathname === '/admin-group';

  if (!session || !room) {
    return isAdminRoute ? (
      <AdminGroup onEnter={setSession} onSpectate={setSpectating} />
    ) : (
      <Landing onEnter={setSession} />
    );
  }

  if (room.gameMode === 'debate') {
    if (!room.debate) return null; // state not fully synced yet, next update fixes it
    const debatePhase = room.debate.phase;

    function sendPrepMessage(text) {
      socket.emit('debate:prepChat:send', { text }, (res) => {
        if (res?.retryAt) setCooldownReadyAt(res.retryAt);
      });
    }

    function sendDebateMessage(text) {
      socket.emit('debate:chat:send', { text }, (res) => {
        if (res?.retryAt) setCooldownReadyAt(res.retryAt);
      });
    }

    const isHost = session.playerId === room.hostId;

    // The host never picks a side and isn't a debater — once the round
    // reaches the merged/ended phases, they get the same read-only,
    // both-sides-at-once view spectators get instead of a chat box.
    if (isHost && (debatePhase === 'debate' || debatePhase === 'ended')) {
      return (
        <div className="min-h-screen flex items-center justify-center px-4 py-8">
          <div className="w-full max-w-3xl">
            <p className="font-black uppercase text-sm text-ink/60 mb-3 text-center">
              {debatePhase === 'ended' ? 'Debate ended' : 'Debate in progress'}
            </p>
            <DebatePane
              title={`${room.debate.sides.A.label} vs ${room.debate.sides.B.label}`}
              messages={debateMessages}
            />
          </div>
        </div>
      );
    }

    switch (debatePhase) {
      case 'picking':
        return <DebateLobby room={room} playerId={session.playerId} />;
      case 'prep':
        return (
          <DebatePrep
            room={room}
            playerId={session.playerId}
            prepMessages={
              room.debate.sides.A.players.some((p) => p.id === session.playerId) ? prepMessages.A : prepMessages.B
            }
            cooldownReadyAt={cooldownReadyAt}
            onSend={sendPrepMessage}
          />
        );
      case 'debate':
        return (
          <DebateChat
            room={room}
            playerId={session.playerId}
            debateMessages={debateMessages}
            cooldownReadyAt={cooldownReadyAt}
            onSend={sendDebateMessage}
          />
        );
      case 'ended':
        return <DebateEnded room={room} playerId={session.playerId} debateMessages={debateMessages} />;
      default:
        return <DebateLobby room={room} playerId={session.playerId} />;
    }
  }

  // Only known once the round is over — never leaked to the client before
  // the reveal, so ChatHistory can't highlight the impostor mid-game.
  const impostorId = room.phase === 'reveal' ? revealResult?.impostorId : null;

  switch (room.phase) {
    case 'lobby':
      return <Lobby room={room} playerId={session.playerId} />;
    case 'chat':
      return <Game room={room} playerId={session.playerId} />;
    case 'vote':
      return <Vote room={room} playerId={session.playerId} />;
    case 'reveal':
      return <Reveal room={room} playerId={session.playerId} result={revealResult} impostorId={impostorId} />;
    default:
      return <Lobby room={room} playerId={session.playerId} />;
  }
}
