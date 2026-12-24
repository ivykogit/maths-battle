import { FAMILY_NAME, PROFILES, type Profile } from '../../data/profiles';

export function ProfilePicker({ onSelect }: { onSelect: (profile: Profile) => void }) {
  return (
    <div className="flex flex-col items-center gap-6 py-6">
      <div className="text-center">
        <p className="text-5xl" aria-hidden="true">
          ➗✖️➕
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-indigo-900">Family Maths Battle</h1>
        <p className="mt-1 text-indigo-700">Who is playing?</p>
      </div>
      <ul className="grid w-full grid-cols-2 gap-4">
        {PROFILES.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onSelect(p)}
              className="flex min-h-40 w-full flex-col items-center justify-center gap-2 rounded-3xl bg-white p-4 shadow-lg transition hover:scale-[1.02] focus-visible:outline-4 focus-visible:outline-indigo-500 motion-reduce:transition-none motion-reduce:hover:scale-100"
            >
              <span
                className={`flex h-20 w-20 items-center justify-center rounded-full text-4xl ${p.colour}`}
                role="img"
                aria-label={p.avatarLabel}
              >
                {p.avatar}
              </span>
              <span className="text-lg font-bold text-indigo-900">{p.displayName}</span>
              <span className="text-sm text-slate-600">{p.yearGroup}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="rounded-xl bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
        {FAMILY_NAME}: fictional development profiles. Progress is saved on this device only.
      </p>
    </div>
  );
}
