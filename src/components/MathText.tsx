import { partsToText, type PromptPart } from '@mb/engine';

/** Renders structured maths parts. Text is rendered by React, so it is always escaped. */
export function MathText({ parts, className = '' }: { parts: readonly PromptPart[]; className?: string }) {
  return (
    <span className={className}>
      <span className="sr-only">{partsToText(parts)}</span>
      {parts.map((part, i) => (
        <Part key={i} part={part} />
      ))}
    </span>
  );
}

function Part({ part }: { part: PromptPart }) {
  if (part.kind === 'text') return <span aria-hidden="true">{part.value}</span>;
  if (part.kind === 'power') {
    return (
      <span aria-hidden="true">
        {part.base}
        <sup>{part.exp}</sup>
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-1 align-middle">
      {part.whole !== undefined && <span>{part.whole}</span>}
      <span className="inline-flex flex-col items-center leading-none">
        <span className="px-1">{part.num}</span>
        <span className="block w-full border-t-2 border-current" />
        <span className="px-1">{part.den}</span>
      </span>
    </span>
  );
}
