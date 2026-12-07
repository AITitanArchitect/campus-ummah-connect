import { describe, expect, it } from 'vitest';
import { translations, translateCategory, translateGender, translateMarital } from '@/lib/i18n';

describe('Modern Standard Arabic i18n dictionary', () => {
  it('has matching non-empty Arabic keys for every English key', () => {
    const enKeys = Object.keys(translations.en) as Array<keyof typeof translations.en>;
    for (const key of enKeys) {
      expect(translations.ar[key]).toBeTruthy();
      expect(translations.ar[key].trim().length).toBeGreaterThan(0);
    }
  });

  it('translates categories, marital statuses, and genders into Arabic', () => {
    expect(translateCategory('job_offer', 'ar')).toBe('فرصة عمل');
    expect(translateMarital('single', 'ar')).toContain('أعزب');
    expect(translateGender('female', 'ar')).toBe('أخت');
  });
});
