const fallbackColors = ['mint', 'yolk', 'grape', 'cherry'];

const colorClasses = {
  mint: 'bg-mint',
  yolk: 'bg-yolk',
  grape: 'bg-grape',
  cherry: 'bg-cherry',
};

export function colorClassFor(player, index) {
  return colorClasses[player.color ?? fallbackColors[index % fallbackColors.length]];
}

export default function PlayerList({ players, hostId, selectable, onSelect, selectedId, showHost = false }) {
  return (
    <div className="flex flex-wrap gap-3">
      {players.map((p, i) => {
        const isDead = p.alive === false;
        const clickable = selectable && !isDead;
        return (
          <button
            key={p.id}
            disabled={!clickable}
            onClick={() => clickable && onSelect?.(p.id)}
            className={`
              flex items-center gap-2 px-4 py-2 border-[3px] border-ink rounded-full
              font-bold text-sm transition-all duration-100
              ${colorClassFor(p, i)}
              ${isDead ? 'opacity-40 line-through' : 'shadow-sm'}
              ${clickable ? 'hover:shadow-hover hover:-translate-y-0.5 cursor-pointer' : ''}
              ${selectedId === p.id ? 'ring-4 ring-ink' : ''}
            `}
          >
            {p.name}
            {showHost && p.id === hostId && <span className="text-xs uppercase">host</span>}
            {p.connected === false && <span className="text-xs">(offline)</span>}
          </button>
        );
      })}
    </div>
  );
}
