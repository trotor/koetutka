import { isPast, type Event } from '@koetutka/shared';

/**
 * Suosikkien vienti TassuTie-sovellukseen (koiran treenipäiväkirja). TassuTie avautuu
 * linkillä tassutie://kokeet/tuo?ids=…, jossa ovat Koetutkan koetunnukset; TassuTie
 * näyttää kokeet ja käyttäjä lisää ne koiran kalenteriin.
 *
 * Ilman TassuTieta (tai vanhalla versiolla, joka ei tunne linkkiä) tarjotaan asennusta
 * kaupasta tai TassuTien verkkoversiota, jossa tuonti toimii samoin.
 */
const APP_BASE = 'tassutie://kokeet/tuo';
const WEB_BASE = 'https://app.tassutie.com/m/trials/import';
const STORE_IOS = 'https://apps.apple.com/app/tassutie/id6769480541';
const STORE_ANDROID = 'https://play.google.com/store/apps/details?id=com.tassutie.app';

export interface TassuTieDeps {
  os: string;
  canOpenURL: (url: string) => Promise<boolean>;
  openURL: (url: string) => Promise<unknown>;
  alert: (
    title: string,
    message?: string,
    buttons?: { text: string; style?: 'cancel' | 'default'; onPress?: () => void }[],
  ) => void;
}

export function tassuTieLinks(ids: string[]): { app: string; web: string } {
  const q = `?ids=${ids.map(encodeURIComponent).join(',')}`;
  return { app: APP_BASE + q, web: WEB_BASE + q };
}

export function tassuTieStoreUrl(os: string): string {
  return os === 'ios' ? STORE_IOS : STORE_ANDROID;
}

export async function openInTassuTie(events: Event[], deps: TassuTieDeps, today: Date = new Date()): Promise<void> {
  // TassuTie tuntee vain tulevat kokeet, joten menneitä ei lähetetä.
  const ids = events.filter((e) => !isPast(e, today)).map((e) => e.id);
  if (ids.length === 0) {
    deps.alert('Ei tulevia suosikkeja', 'TassuTiehen viedään tulevat suosikkikokeet. Lisää suosikkeja Selaa-näytössä.');
    return;
  }
  const links = tassuTieLinks(ids);
  const installed = await deps.canOpenURL(APP_BASE).catch(() => false);
  if (installed) {
    await deps.openURL(links.app);
    return;
  }
  deps.alert(
    'Asenna tai päivitä TassuTie',
    'TassuTie on koiran treenipäiväkirja, johon suosikkikokeet siirtyvät koiran kalenteriin. Asenna tai päivitä sovellus ja paina sitten Vie TassuTiehen uudelleen. Voit myös avata kokeet TassuTien verkkoversiossa.',
    [
      { text: 'Peruuta', style: 'cancel' },
      { text: 'Avaa selaimessa', onPress: () => { void deps.openURL(links.web); } },
      { text: 'Asenna TassuTie', onPress: () => { void deps.openURL(tassuTieStoreUrl(deps.os)); } },
    ],
  );
}
