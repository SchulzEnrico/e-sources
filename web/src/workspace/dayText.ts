import { uiLocale } from './lang';

/** A542: Tag JJJJ-MM-TT ausgeschrieben in der Sprache der Oberfläche, z. B. 05.01.2027 */
export function dayText(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(uiLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' });
}
