/**
 * Finds price claims in Markdown that disagree with docs/pricing.json: every
 * amount must be an approved service price unless the line is a quoted
 * comparison or a non-service amount (EXEMPT_LINE). Pure text check, no I/O.
 */

const AMOUNT = /(?:USD|US\$)\s?(\d[\d,]*)|\$\s?(\d[\d,]*)|\b(\d[\d,]*)\s?USD\b/g;
const UNAPPROVED_TIER = /\b(starter|standard|advanced|basic|premium)\b/gi;
// Lines that quote other sellers' offers or non-service amounts are not claims about our prices.
const EXEMPT_LINE = /\b(contra|fiverr|market scan|comparable|positioning|million|per million|freelancer fee)\b/i;
export const SUPERSEDED_MARKER = '<!-- pricing-guard: superseded -->';
/** Put at the end of a line that quotes third-party prices. */
export const QUOTE_MARKER = '<!-- pricing-guard: quote -->';

function amountsIn(text) {
  const found = [];
  for (const m of text.matchAll(AMOUNT)) {
    const raw = m[1] ?? m[2] ?? m[3];
    found.push({ value: Number(raw.replace(/,/g, '')), index: m.index, text: m[0] });
  }
  return found;
}

/** @returns {{ line: number, text: string, reason: string }[]} */
export function findPriceViolations(markdown, pricing) {
  if (markdown.includes(SUPERSEDED_MARKER)) return [];
  const approved = new Map(pricing.services.map(s => [s.name.toLowerCase(), s.price]));
  const allowed = new Set(pricing.services.map(s => s.price));
  const violations = [];
  markdown.split(/\r?\n/).forEach((line, i) => {
    if (EXEMPT_LINE.test(line) || line.includes(QUOTE_MARKER)) return;
    const amounts = amountsIn(line).filter(a => a.value > 0);
    if (amounts.length === 0) return;
    const lower = line.toLowerCase();
    const report = reason => violations.push({ line: i + 1, text: line.trim(), reason });
    for (const a of amounts) {
      if (!allowed.has(a.value)) report(`${a.text} is not an approved service price`);
    }
    for (const m of line.matchAll(UNAPPROVED_TIER)) {
      const near = amounts.find(a => a.index > m.index && a.index - m.index <= 40);
      if (near) report(`"${m[0]} ${near.text}" names a tier that is not in pricing.json`);
    }
    for (const [name, price] of approved) {
      let from = lower.indexOf(name);
      while (from !== -1) {
        const near = amounts.find(a => a.index > from && a.index - from <= name.length + 40);
        if (near && near.value !== price) report(`${name} is USD ${price}, not ${near.text}`);
        from = lower.indexOf(name, from + name.length);
      }
    }
  });
  return violations;
}
