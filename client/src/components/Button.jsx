const variants = {
  primary: 'bg-yolk hover:bg-yellow-300',
  secondary: 'bg-white hover:bg-gray-50',
  accent: 'bg-cherry hover:bg-red-400',
  mint: 'bg-mint hover:bg-emerald-300',
};

export default function Button({ children, variant = 'primary', className = '', disabled, ...props }) {
  return (
    <button
      disabled={disabled}
      className={`
        ${variants[variant]}
        border-[3px] border-ink rounded-full
        px-6 py-3 font-bold text-ink
        shadow-md
        transition-all duration-100
        disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-md disabled:translate-x-0 disabled:translate-y-0
        ${disabled ? '' : 'hover:shadow-hover hover:-translate-y-0.5 active:shadow-none active:translate-x-[4px] active:translate-y-[4px]'}
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
}
