const bubbleColorClasses = {
  mint: 'bg-mint',
  yolk: 'bg-yolk',
  grape: 'bg-grape',
  cherry: 'bg-cherry',
};

// Debate mode colors bubbles by side (not the player's random individual
// color) so it's instantly clear who's arguing for what.
const sideColorClasses = {
  A: 'bg-mint',
  B: 'bg-cherry',
};

export default function MessageBubble({ message, isMine, isImpostor }) {
  const bubbleColor = message.side
    ? sideColorClasses[message.side] ?? 'bg-white'
    : bubbleColorClasses[message.color] ?? 'bg-white';

  return (
    <div
      className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
      style={isImpostor ? { paddingTop: 14, paddingBottom: 14 } : undefined}
    >
      <div className={`max-w-[75%] ${isMine ? 'items-end' : 'items-start'} flex flex-col`}>
        {(!isMine || isImpostor) && (
          <span className="text-xs font-bold text-ink/60 mb-0.5 px-1">
            {message.name}
            {isImpostor && <span className="text-cherry font-black"> — AI</span>}
          </span>
        )}
        <div
          className={`
            border-[3px] px-4 py-2 font-medium text-sm shadow-sm
            ${bubbleColor}
            ${isMine ? 'rounded-2xl rounded-br-sm' : 'rounded-2xl rounded-bl-sm'}
            ${isImpostor ? 'relative z-10 border-cherry animate-heartbeat' : 'border-ink'}
          `}
        >
          {message.text}
        </div>
      </div>
    </div>
  );
}
