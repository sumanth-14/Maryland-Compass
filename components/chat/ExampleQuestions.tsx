const EXAMPLES = [
  "How do I renew my driver's license?",
  "How do I apply for food help (SNAP)?",
  "How do I file for unemployment?",
];

export function ExampleQuestions({ onPick }: { onPick: (question: string) => void }) {
  return (
    <div className="mt-6">
      <p className="font-bold">Not sure where to start? Tap one:</p>
      <div className="mt-3 flex flex-col gap-3">
        {EXAMPLES.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onPick(q)}
            className="min-h-11 rounded-xl border-2 border-maryland-red px-4 py-3 text-left font-semibold text-maryland-red transition-colors duration-150 hover:bg-maryland-gold-pale"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
