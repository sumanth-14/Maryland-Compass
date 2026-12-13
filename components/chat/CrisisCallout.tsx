import { CRISIS_COPY, CRISIS_ORDER, crisisNumbers, type CrisisKind } from "@/lib/safety/crisis";

export function CrisisCallout({ kinds }: { kinds: CrisisKind[] }) {
  const ordered = CRISIS_ORDER.filter((k) => kinds.includes(k));
  return (
    <section
      role="region"
      aria-label="Urgent help"
      className="mb-3 rounded-xl border-4 border-maryland-red bg-maryland-gold-pale p-4"
    >
      {ordered.map((kind) => (
        <div key={kind} className="mb-2">
          <h3 className="text-lg font-extrabold">{CRISIS_COPY[kind].headline}</h3>
          <p>{CRISIS_COPY[kind].body}</p>
        </div>
      ))}
      <div className="mt-3 flex flex-wrap gap-2">
        {crisisNumbers(kinds).map((n) => (
          <a
            key={n.tel}
            href={`tel:${n.tel}`}
            className="inline-flex min-h-11 items-center rounded-lg bg-maryland-red px-5 font-bold text-white"
          >
            {n.label}
          </a>
        ))}
      </div>
    </section>
  );
}
