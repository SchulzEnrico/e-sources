/** A501 (F-80): Die Desktop-App fragt erst nach dem Ordner, darum sagt „Alles sichern“ dort nicht schon „Gesichert“. */
import { expect, it } from 'vitest';
import { FULL_BACKUP_TEXT } from './terms';
import app from '../App.tsx?raw';

it('„Alles sichern“ in der Desktop-App nennt den offenen Schritt, im Browser bleibt „Gesichert“', () => {
  expect(FULL_BACKUP_TEXT.chooseFolder).toContain('Ordner');
  expect(FULL_BACKUP_TEXT.chooseFolder).not.toContain('Gesichert');
  expect(app).toContain('desktopVersion() ? FULL_BACKUP_TEXT.chooseFolder : FULL_BACKUP_TEXT.saved(file.name)');
});
