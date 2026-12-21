import { beirutHour, formatExpiry, greeting, initials, isPast, truncate } from '../format';

describe('format utils', () => {
  const now = new Date('2026-06-16T12:00:00.000Z');

  describe('beirutHour', () => {
    it('applies UTC+3 during summer DST', () => {
      // 2026-06-16 12:00 UTC -> 15:00 in Beirut (EEST)
      expect(beirutHour(new Date('2026-06-16T12:00:00.000Z'))).toBe(15);
    });

    it('applies UTC+2 in winter', () => {
      // 2026-01-15 12:00 UTC -> 14:00 in Beirut (EET)
      expect(beirutHour(new Date('2026-01-15T12:00:00.000Z'))).toBe(14);
    });

    it('switches on the last Sunday of March', () => {
      // Last Sunday of March 2026 is the 29th.
      expect(beirutHour(new Date('2026-03-28T12:00:00.000Z'))).toBe(14); // EET
      expect(beirutHour(new Date('2026-03-29T12:00:00.000Z'))).toBe(15); // EEST
    });

    it('switches back on the last Sunday of October', () => {
      // Last Sunday of October 2026 is the 25th.
      expect(beirutHour(new Date('2026-10-24T12:00:00.000Z'))).toBe(15); // EEST
      expect(beirutHour(new Date('2026-10-25T12:00:00.000Z'))).toBe(14); // EET
    });

    it('wraps past midnight', () => {
      // 22:00 UTC + 3 -> 01:00 next day in Beirut
      expect(beirutHour(new Date('2026-06-16T22:00:00.000Z'))).toBe(1);
    });
  });

  describe('greeting', () => {
    it('says good morning before noon Beirut time', () => {
      // 06:00 UTC -> 09:00 Beirut
      expect(greeting(new Date('2026-06-16T06:00:00.000Z'))).toBe('Good morning');
    });

    it('says good afternoon between noon and 18:00', () => {
      // 12:00 UTC -> 15:00 Beirut
      expect(greeting(new Date('2026-06-16T12:00:00.000Z'))).toBe('Good afternoon');
    });

    it('says good evening from 18:00', () => {
      // 18:00 UTC -> 21:00 Beirut
      expect(greeting(new Date('2026-06-16T18:00:00.000Z'))).toBe('Good evening');
    });

    it('says good morning just after midnight Beirut time', () => {
      // 22:00 UTC -> 01:00 Beirut
      expect(greeting(new Date('2026-06-16T22:00:00.000Z'))).toBe('Good morning');
    });
  });

  describe('isPast', () => {
    it('returns true for past dates', () => {
      expect(isPast('2026-06-15T12:00:00.000Z', now)).toBe(true);
    });
    it('returns false for future dates', () => {
      expect(isPast('2026-06-17T12:00:00.000Z', now)).toBe(false);
    });
    it('returns false for null/invalid', () => {
      expect(isPast(null, now)).toBe(false);
      expect(isPast('not-a-date', now)).toBe(false);
    });
  });

  describe('formatExpiry', () => {
    it('handles no expiry', () => {
      expect(formatExpiry(null, now)).toBe('No expiry');
    });
    it('marks past dates as expired', () => {
      expect(formatExpiry('2026-06-10T12:00:00.000Z', now)).toBe('Expired');
    });
    it('describes future dates', () => {
      expect(formatExpiry('2026-06-19T12:00:00.000Z', now)).toMatch(/Expires/);
    });
  });

  describe('truncate', () => {
    it('leaves short strings intact', () => {
      expect(truncate('hello', 10)).toBe('hello');
    });
    it('truncates long strings with an ellipsis', () => {
      expect(truncate('hello world', 5)).toBe('hell…');
    });
  });

  describe('initials', () => {
    it('builds two-letter initials from a full name', () => {
      expect(initials('Mohamed Daoud')).toBe('MD');
    });
    it('handles single names', () => {
      expect(initials('Mohamed')).toBe('M');
    });
    it('handles empty/nullish input', () => {
      expect(initials(null)).toBe('');
      expect(initials('   ')).toBe('');
    });
  });
});
