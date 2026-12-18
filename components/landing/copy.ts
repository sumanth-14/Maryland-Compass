// All landing-page wording lives here so the "not official" message has one source of truth.
export const STRIP_TEXT = "NOT A GOVERNMENT WEBSITE · Independent project";
export const SHORT_NOTICE = "Unofficial helper, not a government site.";

export const CHAT_CAUTION = "Answers come from AI and can be wrong. Check with the agency before you act.";

export const PAGE_TITLE = "Maryland Compass: plain answers about Maryland services (unofficial)";
export const PAGE_DESCRIPTION =
  "An independent, unofficial helper for questions about Maryland state services. Not a government website.";

export const HEADLINE_LEAD = "Straight answers about ";
export const HEADLINE_MARKED = "Maryland services.";
export const INTRO =
  "Ask about your driver's license, food help, unemployment and more. You get a plain answer and a link to the official page it came from.";
export const CTA_TEXT = "Ask a question";
export const CTA_NOTE = "Free. No sign-up. We never ask your name.";

export const DISCLAIMER_TITLE = "Please read";
export const DISCLAIMER_TEXT =
  "This site is not run, funded or approved by the State of Maryland or any government agency. Answers are written by a computer program (AI) from public state web pages and can be wrong or out of date. Check with the agency before you act. It gives information, not legal or medical advice.";

export const EXAMPLE_CAPTION = "Example from the real app";

export const STEPS_TITLE = "How it works";
export const STEPS = [
  { title: "Ask in your own words.", detail: "Type it the way you would say it." },
  { title: "Read the answer.", detail: "Short and plain, based on official state pages." },
  { title: "Check the source.", detail: "Tap a number to see where the answer came from." },
];

export const TOPICS_TITLE = "What you can ask about";
export const TOPICS = [
  "Driver's licenses and ID cards",
  "REAL ID",
  "Vehicle registration, titles and plates",
  "Disability parking",
  "Food help (SNAP)",
  "Cash assistance",
  "Unemployment insurance",
  "Health coverage through Maryland Health Connection",
];

export const LIMITS_TITLE = "What it can't do";
export const LIMITS = [
  "It cannot apply for you, or see your case or account.",
  "It gives information, not legal or medical advice.",
  "It only knows the pages we have added, so it may say it is not sure. Then it points you to 211.",
  "It can be wrong or out of date. Check with the agency.",
  "English only, for now.",
];

export const PRIVACY_TITLE = "Your privacy";
export const PRIVACY = [
  "No accounts. We do not ask who you are.",
  "We save questions so we can fix mistakes. Before saving, we try to remove Social Security numbers, phone numbers, card numbers, emails and birth dates. We may miss some.",
  "Your question is sent to the AI companies that help run this app.",
  "We keep a scrambled code made from your internet address, only to stop abuse.",
  "We count page visits, without cookies and without your name, to see how the site is used.",
  "Please do not type your name or address.",
];

export const EMERGENCY_LINES: Array<{ lead: string; tel: "911" | "988" | "211" }> = [
  { lead: "In an emergency call", tel: "911" },
  { lead: "For crisis support call or text", tel: "988" },
  { lead: "For help finding local services call", tel: "211" },
];

export const CLOSING_TITLE = "Ready? Ask your question.";
