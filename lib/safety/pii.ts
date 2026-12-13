const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
const SSN = /(?<!\d)\d{3}[- ]\d{2}[- ]\d{4}(?!\d)/g;
const DOB = /(?<!\d)(?:0?[1-9]|1[0-2])[/-](?:0?[1-9]|[12]\d|3[01])[/-](?:19|20)\d{2}(?!\d)/g;
const CARD = /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g;
const PHONE = /(?<!\d)(?:\+?1[\s.-]?)?(?:\(\d{3}\)\s?|\d{3}[\s.-]?)\d{3}[\s.-]?\d{4}(?!\d)/g;
const LONG_DIGITS = /(?<!\d)\d{9,}(?!\d)/g;

function luhnValid(digits: string): boolean {
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

export function scrubPii(text: string): { text: string; redactions: number } {
  let redactions = 0;
  const replace = (input: string, pattern: RegExp, placeholder: string, accept?: (m: string) => boolean) =>
    input.replace(pattern, (match) => {
      if (accept && !accept(match)) return match;
      redactions++;
      return placeholder;
    });

  let out = replace(text, EMAIL, "[email removed]");
  out = replace(out, SSN, "[SSN removed]");
  // A date in the future is an appointment or deadline, not a birth date.
  out = replace(out, DOB, "[date of birth removed]", (m) => Number(m.slice(-4)) <= new Date().getFullYear());
  out = replace(out, CARD, "[card number removed]", (m) => luhnValid(m.replace(/\D/g, "")));
  out = replace(out, PHONE, "[phone removed]");
  out = replace(out, LONG_DIGITS, "[number removed]");
  return { text: out, redactions };
}
