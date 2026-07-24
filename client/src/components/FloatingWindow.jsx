import { useState } from 'react';

// A floating, minimizable overlay window — used for things like the round
// reveal so it doesn't force the underlying layout (e.g. chat history) to
// make room for it; it just floats on top and can be tucked away without
// losing the content underneath.
export default function FloatingWindow({ title, children }) {
  const [minimized, setMinimized] = useState(false);

  if (minimized) {
    return (
      <button
        onClick={() => setMinimized(false)}
        className="
          fixed bottom-6 right-6 z-50
          bg-yolk border-[3px] border-ink rounded-full
          px-5 py-3 font-bold shadow-md
          hover:shadow-hover hover:-translate-y-0.5
          transition-all duration-100
        "
      >
        {title}
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-ink/30">
      <div className="w-full max-w-md bg-white border-[3px] border-ink rounded-md shadow-lg overflow-hidden">
        <div className="flex items-center justify-between border-b-[3px] border-ink bg-cream px-4 py-2">
          <span className="font-black uppercase text-sm">{title}</span>
          <button
            onClick={() => setMinimized(true)}
            aria-label="Minimize"
            className="w-7 h-7 flex items-center justify-center border-[3px] border-ink rounded-full bg-yolk font-black text-xs hover:-translate-y-0.5 transition-all duration-100"
          >
            _
          </button>
        </div>
        <div className="p-8 text-center">{children}</div>
      </div>
    </div>
  );
}
