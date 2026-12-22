import { APP_VERSION } from '../../../src/workspace/version';

/**
 * A353 (F-282): Logo wie E-Sources. A411 (Enrico 20.12. 08:54–08:57 „Es soll das Z sein, was wie bei E-Sources das E ist … Es soll auch hier hin …
 * nur bei diesen Hintergründen soll E-Sources als gesamtes Logo aufgeführt sein“): Im Kopf steht nur das App-Symbol – das Z aus dem Schriftzug
 * „zen“, gebaut wie das E von E-Sources (rote Fläche, Chromrand). A411 nachgebessert (Enrico 09:26 „Das Z ist aber nicht das gleiche wie vorhin … das muss das aus dem Screenshot sein“): drei Balken wie der Portfolio-Knopf vom 17.12. (oben, schräge Mitte, unten). `?v=` bei jeder Änderung hochzählen, sonst zeigen Browser und iPhone das alte Symbol. Dieselbe Datei ist Favicon und Vorlage für das App-Symbol (`public/`).
 */
export function Logo({ alt }: { alt: string }) {
  return (
    <span className="logo" role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <img src={`${import.meta.env.BASE_URL}favicon.svg?v=z2`} alt="" width={36} height={36} />
    </span>
  );
}

/** A471 (F-284, Enrico 22.12. 16:29 „Versionsnummer in die Ansicht. Unauffällig aber ohne Klick sichtbar“): Symbol im Kopf mit der Nummer klein darunter, dieselbe wie in E-Sources. */
export function HeadLogo({ alt }: { alt: string }) {
  return (
    <span className="headlogo" title={`ES-zen, Version ${APP_VERSION}`}>
      <Logo alt={alt} />
      <span className="headlogo__ver"><span className="sr">Version </span>{APP_VERSION}</span>
    </span>
  );
}
