const shadows = {
  sm: 'shadow-sm',
  md: 'shadow-md',
  lg: 'shadow-lg',
};

export default function Card({ children, className = '', shadow = 'lg' }) {
  return (
    <div className={`border-[3px] border-ink rounded-md bg-white ${shadows[shadow]} ${className}`}>
      {children}
    </div>
  );
}
