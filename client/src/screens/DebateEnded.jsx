import Card from '../components/Card.jsx';
import MessageBubble from '../components/MessageBubble.jsx';

export default function DebateEnded({ room, playerId, debateMessages }) {
  const debate = room.debate;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-2xl p-6 flex flex-col" style={{ minHeight: '70vh' }}>
        <div className="flex items-center gap-2 mb-4 bg-white border-[3px] border-ink rounded-md p-3 shadow-sm">
          <span className="border-[3px] border-ink rounded-full px-3 py-1 text-xs font-bold bg-mint">
            {debate.sides.A.label}
          </span>
          <span className="font-black text-ink/40">vs</span>
          <span className="border-[3px] border-ink rounded-full px-3 py-1 text-xs font-bold bg-cherry">
            {debate.sides.B.label}
          </span>
          <span className="ml-auto font-black uppercase text-sm text-ink/60">Debate ended</span>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {debateMessages.map((m) => (
            <MessageBubble key={m.id} message={m} isMine={m.playerId === playerId} />
          ))}
        </div>
      </Card>
    </div>
  );
}
