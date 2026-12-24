import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md',
  secondary: 'bg-white text-indigo-700 ring-2 ring-indigo-200 hover:ring-indigo-400',
  ghost: 'text-indigo-700 hover:bg-indigo-50',
};

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-2xl px-5 py-3 text-lg font-bold transition focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl bg-white p-5 shadow-lg ${className}`}>{children}</section>;
}

export function ScreenHeader({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <header className="mb-4 flex items-center gap-3">
      {onBack && (
        <Button variant="ghost" onClick={onBack} aria-label="Back" className="px-3">
          ←
        </Button>
      )}
      <h1 className="text-2xl font-extrabold text-indigo-900">{title}</h1>
    </header>
  );
}

export function formatMs(ms: number): string {
  const totalSeconds = ms / 1000;
  if (totalSeconds < 60) return `${totalSeconds.toFixed(1)}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.round(totalSeconds % 60);
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
}
