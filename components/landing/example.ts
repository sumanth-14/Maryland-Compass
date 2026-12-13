import type { SourceCard } from "@/lib/types";

// Captured from the running app on 2026-12-12 for the question below; kept verbatim.
export const EXAMPLE_QUESTION = "How do I apply for SNAP?";

export const EXAMPLE_ANSWER = [
  "You can apply for SNAP in a few ways:",
  "",
  "- **Online** at MarylandBenefits. [1]",
  "- **At your local department of social services.** They will give or mail you an application the same day you ask. You can ask in person, by phone, or by mail. [1]",
  "- **Download an application** and turn it in as soon as possible. [1]",
].join("\n");

export const EXAMPLE_SOURCES: SourceCard[] = [
  {
    n: 1,
    title: "Apply for SNAP (Food Supplement Program)",
    url: "https://dhs.maryland.gov/supplemental-nutrition-assistance-program/applying-for-the-food-supplement-program/",
    snippet:
      "There are several ways to file an application for the Supplemental Nutrition Assistance Program (SNAP) benefits. You may file an application online at MarylandBenefits. Additionally, local departments…",
    score: 0.69,
  },
];
