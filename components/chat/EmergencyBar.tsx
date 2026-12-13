const link = "inline-flex min-h-11 min-w-11 items-center justify-center px-1 font-bold text-maryland-gold underline focus-visible:outline-maryland-gold";
const group = "whitespace-nowrap";
const sep = "hidden sm:inline";

export function EmergencyBar() {
  return (
    <nav
      aria-label="Emergency numbers"
      className="flex flex-wrap items-center justify-center gap-x-3 bg-ink px-4 text-white"
    >
      <span className={group}>
        Emergency{" "}
        <a href="tel:911" className={link}>
          911
        </a>
      </span>{" "}
      <span aria-hidden="true" className={sep}>
        ·
      </span>{" "}
      <span className={group}>
        Crisis support{" "}
        <a href="tel:988" className={link}>
          988
        </a>
      </span>{" "}
      <span aria-hidden="true" className={sep}>
        ·
      </span>{" "}
      <span className={group}>
        Find services{" "}
        <a href="tel:211" className={link}>
          211
        </a>
      </span>
    </nav>
  );
}
