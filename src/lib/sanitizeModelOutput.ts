/**
 * Strip vision-model grounding markup without destroying normal text.
 * Do not trim() here — streaming chunks need leading/trailing spaces preserved.
 */
const GROUNDING_TAG_RE =
  /<\/?(?:point|box|quad|ref|region|bbox|polygon)(?:\s[^>]*)?>/gi

const COORD_LIST_RE =
  /\[\(\s*\d+\s*,\s*\d+\s*\)(?:\s*,\s*\(\s*\d+\s*,\s*\d+\s*\))*\]/g

export function stripGroundingMarkup(text: string): string {
  return text.replace(GROUNDING_TAG_RE, '').replace(COORD_LIST_RE, '')
}

/** Final cleanup when a message is complete. */
export function sanitizeModelOutput(text: string): string {
  return stripGroundingMarkup(text)
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
