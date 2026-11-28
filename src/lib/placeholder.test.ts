import { describe, expect, it } from 'vitest';
import { containsPlaceholder, isPlaceholder } from './placeholder';

describe('isPlaceholder', () => {
  it('recognises a bracketed value the owner has not filled in yet', () => {
    expect(isPlaceholder('[hello@uncava.com]')).toBe(true);
  });

  it('treats a real value as real', () => {
    expect(isPlaceholder('hello@uncava.com')).toBe(false);
  });

  it('does not mistake a sentence that merely contains brackets for a placeholder', () => {
    expect(isPlaceholder('Write to [hello] or [sales]')).toBe(false);
  });
});

describe('containsPlaceholder', () => {
  it('finds a placeholder inside a sentence', () => {
    expect(containsPlaceholder('[Confirm: which integrations exist.]')).toBe(true);
    expect(containsPlaceholder('Write to us at [hello@uncava.com] today')).toBe(true);
  });

  it('does not mistake a Markdown link or plain prose for one', () => {
    expect(containsPlaceholder('Read the [docs](/docs).')).toBe(false);
    expect(containsPlaceholder('Your team approves every change.')).toBe(false);
  });
});
