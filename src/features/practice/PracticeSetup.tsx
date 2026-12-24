import { DIFFICULTIES, TOPICS, TOPIC_LABELS, type Difficulty, type TopicChoice } from '@mb/engine';
import { useState } from 'react';
import { Button, ScreenHeader } from '../../components/ui';

const TOPIC_ICONS: Record<TopicChoice, string> = {
  mixed: '🎲',
  fractions: '🍕',
  decimals: '🔢',
  percentages: '💯',
  hcf: '🧩',
  lcm: '🔁',
  algebra: '🔤',
  wordproblems: '📖',
};

const DIFFICULTY_LABELS: Record<Difficulty, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

interface Props {
  onStart: (topic: TopicChoice, difficulty: Difficulty) => void;
  onBack: () => void;
}

export function PracticeSetup({ onStart, onBack }: Props) {
  const [topic, setTopic] = useState<TopicChoice>('mixed');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const choices: TopicChoice[] = ['mixed', ...TOPICS];

  return (
    <div className="flex flex-col gap-5">
      <ScreenHeader title="Practice" onBack={onBack} />

      <fieldset>
        <legend className="mb-2 text-lg font-bold text-indigo-900">Topic</legend>
        <div className="grid grid-cols-2 gap-3">
          {choices.map((t) => {
            const selected = t === topic;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={selected}
                onClick={() => setTopic(t)}
                className={`flex min-h-16 items-center gap-2 rounded-2xl px-3 py-2 text-left font-bold transition focus-visible:outline-4 focus-visible:outline-indigo-500 motion-reduce:transition-none ${
                  selected ? 'bg-indigo-600 text-white shadow-md' : 'bg-white text-indigo-900 shadow'
                }`}
              >
                <span className="text-2xl" aria-hidden="true">
                  {TOPIC_ICONS[t]}
                </span>
                <span>{t === 'mixed' ? 'Mixed' : TOPIC_LABELS[t]}</span>
                {selected && <span className="ml-auto" aria-hidden="true">✓</span>}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-lg font-bold text-indigo-900">Level</legend>
        <div className="grid grid-cols-3 gap-3">
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={d === difficulty}
              onClick={() => setDifficulty(d)}
              className={`min-h-14 rounded-2xl font-bold transition focus-visible:outline-4 focus-visible:outline-indigo-500 motion-reduce:transition-none ${
                d === difficulty ? 'bg-indigo-600 text-white shadow-md' : 'bg-white text-indigo-900 shadow'
              }`}
            >
              {DIFFICULTY_LABELS[d]}
            </button>
          ))}
        </div>
      </fieldset>

      <Button onClick={() => onStart(topic, difficulty)} className="min-h-16 text-xl">
        Start 10 questions
      </Button>
    </div>
  );
}
