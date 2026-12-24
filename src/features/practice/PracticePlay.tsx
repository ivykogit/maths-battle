import { TOPIC_LABELS, type Question } from '@mb/engine';
import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { MathText } from '../../components/MathText';
import { Button, formatMs } from '../../components/ui';
import { answer, isFinished, next, startState, type PracticeState, type QuestionResult } from './session';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

type Action = { type: 'answer'; choice: number; elapsedMs: number } | { type: 'next' };

function reducer(state: PracticeState, action: Action): PracticeState {
  return action.type === 'answer' ? answer(state, action.choice, action.elapsedMs) : next(state);
}

interface Props {
  questions: Question[];
  onFinish: (state: PracticeState) => void;
  onQuit: (state: PracticeState) => void;
}

export function PracticePlay({ questions, onFinish, onQuit }: Props) {
  const [state, dispatch] = useReducer(reducer, questions, startState);
  const finished = isFinished(state);

  useEffect(() => {
    if (finished) onFinish(state);
  }, [finished, state, onFinish]);

  const question = state.questions[state.index];
  if (!question) return null;
  const progress = state.index + (state.revealed ? 1 : 0);
  const totalSoFar = state.results.reduce((sum, r) => sum + r.elapsedMs, 0);

  return (
    <div className="flex flex-col gap-4">
      <div
        className="h-3 overflow-hidden rounded-full bg-indigo-100"
        role="progressbar"
        aria-label="Round progress"
        aria-valuemin={0}
        aria-valuemax={state.questions.length}
        aria-valuenow={progress}
      >
        <div
          className="h-full rounded-full bg-indigo-500 transition-all motion-reduce:transition-none"
          style={{ width: `${(progress / state.questions.length) * 100}%` }}
        />
      </div>

      <QuestionView
        key={state.index}
        number={state.index + 1}
        total={state.questions.length}
        question={question}
        result={state.revealed ? state.results[state.index] : undefined}
        onAnswer={(choice, elapsedMs) => dispatch({ type: 'answer', choice, elapsedMs })}
      />

      <div className="flex gap-3">
        <Button variant="ghost" onClick={() => onQuit(state)} className="flex-1">
          End session
        </Button>
        <Button onClick={() => dispatch({ type: 'next' })} disabled={!state.revealed} className="flex-[2]">
          {state.index + 1 === state.questions.length ? 'See results' : 'Next question'}
        </Button>
      </div>
      <p className="text-center text-sm text-slate-600">Total time so far: {formatMs(totalSoFar)}</p>
    </div>
  );
}

interface QuestionViewProps {
  number: number;
  total: number;
  question: Question;
  result: QuestionResult | undefined;
  onAnswer: (choice: number, elapsedMs: number) => void;
}

/** Keyed by question index, so each question starts its own clock when it mounts. */
function QuestionView({ number, total, question, result, onAnswer }: QuestionViewProps) {
  const [shownAt] = useState(() => performance.now());
  const [now, setNow] = useState(shownAt);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const answered = result !== undefined;

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    if (answered) return;
    const timer = window.setInterval(() => setNow(performance.now()), 100);
    return () => window.clearInterval(timer);
  }, [answered]);

  const elapsed = result ? result.elapsedMs : Math.max(0, now - shownAt);

  return (
    <>
      <div className="flex items-center justify-between text-sm font-semibold text-indigo-800">
        <span>
          Question {number} of {total}
        </span>
        <span>
          <span aria-hidden="true">⏱ </span>
          <span className="sr-only">Time on this question: </span>
          {formatMs(elapsed)}
        </span>
      </div>

      <section className="rounded-3xl bg-white p-5 shadow-lg">
        <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
          {TOPIC_LABELS[question.topic]} · {question.subtopic}
        </p>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-2 text-2xl font-bold leading-relaxed text-slate-900 outline-none"
        >
          <MathText parts={question.prompt} />
        </h1>
      </section>

      <ul className="grid gap-3 sm:grid-cols-2" aria-label="Answers">
        {question.options.map((option, i) => (
          <li key={i}>
            <AnswerButton
              letter={LETTERS[i] as string}
              state={optionState(i, question.correctIndex, result?.choice)}
              disabled={answered}
              onClick={() => onAnswer(i, performance.now() - shownAt)}
            >
              <MathText parts={option} />
            </AnswerButton>
          </li>
        ))}
      </ul>

      <div aria-live="polite">
        {result && (
          <section
            className={`rounded-3xl p-5 shadow-lg ring-2 ${result.correct ? 'bg-emerald-50 ring-emerald-400' : 'bg-rose-50 ring-rose-400'}`}
          >
            <h2 className={`text-xl font-extrabold ${result.correct ? 'text-emerald-800' : 'text-rose-800'}`}>
              {result.correct
                ? '✓ Correct!'
                : `✗ Not quite. The answer is ${LETTERS[question.correctIndex]}.`}
            </h2>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-800">
              {question.explanation.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </>
  );
}

type OptionState = 'idle' | 'correct' | 'wrong' | 'dimmed';

function optionState(index: number, correctIndex: number, choice: number | undefined): OptionState {
  if (choice === undefined) return 'idle';
  if (index === correctIndex) return 'correct';
  if (index === choice) return 'wrong';
  return 'dimmed';
}

const OPTION_STYLES: Record<OptionState, string> = {
  idle: 'bg-white text-slate-900 ring-2 ring-indigo-100 hover:ring-indigo-400',
  correct: 'bg-emerald-600 text-white ring-4 ring-emerald-800',
  wrong: 'bg-rose-600 text-white ring-4 ring-rose-800',
  dimmed: 'bg-white text-slate-600',
};

const OPTION_MARK: Record<OptionState, string> = {
  idle: '',
  correct: '✓ correct',
  wrong: '✗ your answer',
  dimmed: '',
};

interface AnswerButtonProps {
  letter: string;
  state: OptionState;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}

function AnswerButton({ letter, state, disabled, onClick, children }: AnswerButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex min-h-16 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-xl font-bold shadow transition focus-visible:outline-4 focus-visible:outline-indigo-500 disabled:cursor-default motion-reduce:transition-none ${OPTION_STYLES[state]}`}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-base text-indigo-800">
        {letter}
      </span>
      <span className="flex-1">{children}</span>
      {OPTION_MARK[state] && <span className="text-sm font-semibold">{OPTION_MARK[state]}</span>}
    </button>
  );
}
