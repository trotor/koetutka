import { describe, test, expect, vi } from 'vitest';
import type { Event } from '@koetutka/shared';
import { tassuTieLinks, tassuTieStoreUrl, openInTassuTie, type TassuTieDeps } from '../tassutie';

const ev = (id: string, date: string): Event =>
  ({ id, date_sort: `${date}T00:00:00+02:00`, end_date_sort: `${date}T00:00:00+02:00` }) as Event;
const today = new Date('2026-12-19T10:00:00Z');

function deps(canOpen: boolean) {
  const d = {
    os: 'ios',
    canOpenURL: vi.fn(async () => canOpen),
    openURL: vi.fn(async () => {}),
    alert: vi.fn(),
  } satisfies TassuTieDeps;
  return d;
}

describe('tassuTieLinks', () => {
  test('sovelluslinkki ja verkko-osoite samoilla tunnuksilla', () => {
    expect(tassuTieLinks(['a1', 'b2'])).toEqual({
      app: 'tassutie://kokeet/tuo?ids=a1,b2',
      web: 'https://app.tassutie.com/m/trials/import?ids=a1,b2',
    });
  });
});

describe('tassuTieStoreUrl', () => {
  test('App Store iPhonessa, Google Play Androidissa', () => {
    expect(tassuTieStoreUrl('ios')).toBe('https://apps.apple.com/app/tassutie/id6769480541');
    expect(tassuTieStoreUrl('android')).toBe('https://play.google.com/store/apps/details?id=com.tassutie.app');
  });
});

describe('openInTassuTie', () => {
  test('avaa TassuTien tulevilla suosikeilla, menneet jäävät pois', async () => {
    const d = deps(true);
    await openInTassuTie([ev('old', '2026-06-01'), ev('new1', '2027-05-01'), ev('new2', '2027-06-01')], d, today);
    expect(d.canOpenURL).toHaveBeenCalledWith('tassutie://kokeet/tuo');
    expect(d.openURL).toHaveBeenCalledWith('tassutie://kokeet/tuo?ids=new1,new2');
    expect(d.alert).not.toHaveBeenCalled();
  });

  test('ehdottaa asennusta tai selainta, jos TassuTie ei avaudu', async () => {
    const d = deps(false);
    await openInTassuTie([ev('new1', '2027-05-01')], d, today);
    expect(d.openURL).not.toHaveBeenCalled();
    const [title, , buttons] = d.alert.mock.calls[0] as unknown as [string, string, { text: string; onPress?: () => void }[]];
    expect(title).toBe('Asenna tai päivitä TassuTie');
    expect(buttons.map((b) => b.text)).toEqual(['Peruuta', 'Avaa selaimessa', 'Asenna TassuTie']);
    buttons[2].onPress?.();
    expect(d.openURL).toHaveBeenLastCalledWith('https://apps.apple.com/app/tassutie/id6769480541');
    buttons[1].onPress?.();
    expect(d.openURL).toHaveBeenLastCalledWith('https://app.tassutie.com/m/trials/import?ids=new1');
  });

  test('ilman tulevia suosikkeja kertoo sen eikä avaa mitään', async () => {
    const d = deps(true);
    await openInTassuTie([ev('old', '2026-06-01')], d, today);
    expect(d.openURL).not.toHaveBeenCalled();
    expect(d.alert).toHaveBeenCalledWith('Ei tulevia suosikkeja', expect.any(String));
  });

  test('jos tarkistus kaatuu, tarjotaan samat vaihtoehdot', async () => {
    const d = deps(true);
    d.canOpenURL.mockRejectedValueOnce(new Error('nope'));
    await openInTassuTie([ev('new1', '2027-05-01')], d, today);
    expect(d.alert.mock.calls[0][0]).toBe('Asenna tai päivitä TassuTie');
  });
});
