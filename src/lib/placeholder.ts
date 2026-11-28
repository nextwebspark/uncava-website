/** Owner-supplied values not yet filled in are written as `[Like this]`; never link or mail to one. */
export function isPlaceholder(value: string): boolean {
  return /^\[[^\]]+\]$/.test(value.trim());
}

/** True when text still holds a placeholder anywhere in it; a Markdown link `[text](url)` is not one. */
export function containsPlaceholder(text: string): boolean {
  return /\[[^\]]+\](?!\()/.test(text);
}
