import { QUESTIONS_PER_ROUND, generateSet, type Difficulty, type Question, type TopicChoice } from '@mb/engine';
import { useCallback, useState } from 'react';
import { AppShell } from './components/AppShell';
import { findProfile, type Profile } from './data/profiles';
import {
  loadActiveProfile,
  loadSessions,
  saveActiveProfile,
  saveSession,
  type PracticeSession,
} from './data/storage';
import { Home } from './features/home/Home';
import { Leaderboard } from './features/leaderboard/Leaderboard';
import { PracticePlay } from './features/practice/PracticePlay';
import { PracticeResults } from './features/practice/PracticeResults';
import { PracticeSetup } from './features/practice/PracticeSetup';
import { summarise, type PracticeState } from './features/practice/session';
import { ProfilePicker } from './features/profiles/ProfilePicker';
import { Progress } from './features/progress/Progress';

interface Round {
  topic: TopicChoice;
  difficulty: Difficulty;
  questions: Question[];
}

type Screen =
  | { name: 'home' }
  | { name: 'setup' }
  | { name: 'play'; round: Round }
  | { name: 'results'; round: Round; session: PracticeSession }
  | { name: 'leaderboard' }
  | { name: 'progress' };

function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] as number;
}

/** crypto.randomUUID is missing on iOS Safari before 15.4, so fall back to random bytes. */
function newSessionId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function newRound(topic: TopicChoice, difficulty: Difficulty): Round {
  return { topic, difficulty, questions: generateSet({ seed: randomSeed(), topic, difficulty }) };
}

export function App() {
  const [profile, setProfile] = useState<Profile | undefined>(() => findProfile(loadActiveProfile()));
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [sessions, setSessions] = useState<PracticeSession[]>(() => loadSessions());

  const selectProfile = (p: Profile | undefined) => {
    saveActiveProfile(p?.id ?? null);
    setProfile(p);
    setScreen({ name: 'home' });
  };

  const finishRound = useCallback(
    (round: Round, state: PracticeState) => {
      if (!profile) return;
      if (state.results.length === 0) {
        setScreen({ name: 'home' });
        return;
      }
      const session = summarise(state, {
        id: newSessionId(),
        playerId: profile.id,
        topic: round.topic,
        difficulty: round.difficulty,
        completedAt: Date.now(),
      });
      saveSession(session);
      setSessions(loadSessions());
      setScreen({ name: 'results', round, session });
    },
    [profile],
  );

  if (!profile) {
    return (
      <AppShell inRound={false}>
        <ProfilePicker onSelect={selectProfile} />
      </AppShell>
    );
  }

  const home = () => setScreen({ name: 'home' });

  return (
    <AppShell inRound={screen.name === 'play'}>
      {screen.name === 'home' && (
        <Home
          profile={profile}
          onPractice={() => setScreen({ name: 'setup' })}
          onLeaderboard={() => setScreen({ name: 'leaderboard' })}
          onProgress={() => setScreen({ name: 'progress' })}
          onSwitch={() => selectProfile(undefined)}
        />
      )}
      {screen.name === 'setup' && (
        <PracticeSetup
          onBack={home}
          onStart={(topic, difficulty) => setScreen({ name: 'play', round: newRound(topic, difficulty) })}
        />
      )}
      {screen.name === 'play' && (
        <PracticePlay
          key={screen.round.questions[0]?.id}
          questions={screen.round.questions}
          onFinish={(state) => finishRound(screen.round, state)}
          onQuit={(state) => finishRound(screen.round, state)}
        />
      )}
      {screen.name === 'results' && (
        <PracticeResults
          session={screen.session}
          total={QUESTIONS_PER_ROUND}
          onAgain={() =>
            setScreen({ name: 'play', round: newRound(screen.round.topic, screen.round.difficulty) })
          }
          onHome={home}
          onLeaderboard={() => setScreen({ name: 'leaderboard' })}
        />
      )}
      {screen.name === 'leaderboard' && <Leaderboard sessions={sessions} activeId={profile.id} onBack={home} />}
      {screen.name === 'progress' && <Progress profile={profile} sessions={sessions} onBack={home} />}
    </AppShell>
  );
}
