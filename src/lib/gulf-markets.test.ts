import { describe, expect, it } from 'vitest';
import { gulfMarkets, saudiArabiaMarket, uaeMarket } from './gulf-markets';
import { containsPlaceholder } from './placeholder';

describe('Gulf market pages', () => {
  it('say something of their own, not the same page with the country swapped', () => {
    const uae = new Set(uaeMarket.context.points.map((point) => point.title));
    const shared = saudiArabiaMarket.context.points.filter((point) => uae.has(point.title));

    expect(shared.length).toBeLessThanOrEqual(1);
    expect(uaeMarket.context.intro).not.toBe(saudiArabiaMarket.context.intro);
  });

  it.each(gulfMarkets.map((market) => [market.page.path, market] as const))(
    '%s answers every question with a confirmed fact',
    (_, market) => {
      for (const entry of market.questions) {
        expect(containsPlaceholder(entry.answer)).toBe(false);
      }
    },
  );
});
