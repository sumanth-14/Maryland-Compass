import { Newsreader } from "next/font/google";
import { Fragment } from "react";
import Link from "next/link";
import { FormattedAnswer } from "@/components/chat/FormattedAnswer";
import { SourceCards } from "@/components/chat/SourceCards";
import { Compass } from "./Compass";
import {
  CLOSING_TITLE,
  CTA_NOTE,
  CTA_TEXT,
  DISCLAIMER_TEXT,
  DISCLAIMER_TITLE,
  EMERGENCY_LINES,
  EXAMPLE_CAPTION,
  HEADLINE_LEAD,
  HEADLINE_MARKED,
  INTRO,
  LIMITS,
  LIMITS_TITLE,
  PRIVACY,
  PRIVACY_TITLE,
  STEPS,
  STEPS_TITLE,
  STRIP_TEXT,
  TOPICS,
  TOPICS_TITLE,
} from "./copy";
import { EXAMPLE_ANSWER, EXAMPLE_QUESTION, EXAMPLE_SOURCES } from "./example";

// Only the landing page uses the serif, so only it pays for the download.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal"],
  weight: "700",
  display: "swap",
});

const cta =
  "block min-h-11 rounded-xl bg-maryland-red px-6 py-4 text-center text-xl font-extrabold text-white sm:inline-block";
const h2 = "font-serif text-3xl font-bold leading-tight";
// Padding grows the tap area to 44px+ while the matching negative margin keeps the text spacing natural.
const telLink =
  "-mx-2 inline-flex min-h-11 items-center px-2 font-bold text-maryland-gold underline focus-visible:outline-maryland-gold";
const [STRIP_A, STRIP_B] = STRIP_TEXT.split(" · ");

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 space-y-2 border-l-4 border-maryland-gold pl-4">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function LandingPage() {
  return (
    <div className={`${newsreader.variable} bg-paper text-ink`}>
      <header>
        <div className="bg-ink px-4 py-3 text-center text-base font-bold tracking-wide text-white">
          <span className="block sm:inline">{STRIP_A}</span>{" "}
          <span data-strip-sep aria-hidden="true" className="hidden sm:inline">
            ·
          </span>{" "}
          <span className="block sm:inline">{STRIP_B}</span>
        </div>
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-5 pt-6 font-serif text-2xl font-bold">
          <Compass className="h-9 w-9" />
          Maryland Compass
        </div>
      </header>

      <main>
        <div className="mx-auto max-w-3xl px-5">
        <section className="relative pb-8 pt-8 sm:pt-12">
          <Compass className="absolute right-0 top-10 hidden h-28 w-28 sm:block" />
          <h1 className="font-serif text-[2.6rem] font-bold leading-[1.05] tracking-tight sm:pr-32 sm:text-6xl">
            {HEADLINE_LEAD}
            <span className="box-decoration-clone bg-[linear-gradient(transparent_58%,var(--color-maryland-gold)_58%)]">
              {HEADLINE_MARKED}
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-xl">{INTRO}</p>
          <div className="mt-6">
            <Link href="/chat" className={cta}>
              {CTA_TEXT}
            </Link>
            <p className="mt-3 text-base text-neutral-700">{CTA_NOTE}</p>
          </div>
        </section>
        </div>

      <div data-stripe aria-hidden="true" className="h-3.5 bg-[repeating-linear-gradient(0deg,var(--color-maryland-gold)_0_7px,var(--color-ink)_7px_14px)]" />

      <div className="mx-auto max-w-3xl px-5">
        <aside aria-label="Important notice" className="-mx-5 border-b-2 border-ink bg-white px-5 py-6 sm:mx-0 sm:mt-6 sm:border-2 sm:px-6">
          <h2 className="text-base font-extrabold uppercase tracking-wider">{DISCLAIMER_TITLE}</h2>
          <p className="mt-2 text-lg">{DISCLAIMER_TEXT}</p>
        </aside>

        <section aria-labelledby="example-title" className="py-10">
          <h2 id="example-title" className="text-base font-extrabold uppercase tracking-wider">
            {EXAMPLE_CAPTION}
          </h2>
          <div className="mt-3 rounded-2xl border-2 border-ink bg-white p-4 sm:p-5">
            <div className="ml-10 rounded-xl bg-maryland-gold-pale px-4 py-3">{EXAMPLE_QUESTION}</div>
            <div className="mt-3 rounded-xl border-2 border-neutral-300 p-4">
              <FormattedAnswer text={EXAMPLE_ANSWER} sourceNumbers={[1]} idPrefix="example" />
              <SourceCards sources={EXAMPLE_SOURCES} idPrefix="example" />
            </div>
          </div>
        </section>

        <section aria-labelledby="steps-title" className="pb-10">
          <h2 id="steps-title" className={h2}>
            {STEPS_TITLE}
          </h2>
          <ol className="mt-5 space-y-5">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="font-serif text-5xl font-bold leading-none text-maryland-red">{i + 1}</span>
                <div>
                  <strong className="block text-xl">{step.title}</strong>
                  <span>{step.detail}</span>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="topics-title" className="pb-10">
          <h2 id="topics-title" className={h2}>
            {TOPICS_TITLE}
          </h2>
          <Bullets items={TOPICS} />
        </section>

        <section aria-labelledby="limits-title" className="pb-10">
          <h2 id="limits-title" className={h2}>
            {LIMITS_TITLE}
          </h2>
          <Bullets items={LIMITS} />
        </section>

        <section aria-labelledby="privacy-title" className="pb-10">
          <h2 id="privacy-title" className={h2}>
            {PRIVACY_TITLE}
          </h2>
          <Bullets items={PRIVACY} />
        </section>

        <section className="pb-14">
          <h2 className={h2}>{CLOSING_TITLE}</h2>
          <div className="mt-5">
            <Link href="/chat" className={cta}>
              {CTA_TEXT}
            </Link>
          </div>
        </section>
      </div>
      </main>

      <footer className="bg-ink px-5 py-4 text-center text-white">
        <p className="mx-auto max-w-3xl">
          {EMERGENCY_LINES.map((line, i) => (
            <Fragment key={line.tel}>
              {i > 0 && " "}
              <span data-help-line className="block sm:inline">
                {line.lead}{" "}
                <a href={`tel:${line.tel}`} className={telLink}>
                  {line.tel}
                </a>.
              </span>
            </Fragment>
          ))}
        </p>
      </footer>
    </div>
  );
}
