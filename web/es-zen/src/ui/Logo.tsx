/**
 * A353 (F-282): Logo wie E-Sources. A411 (Enrico 20.12. 08:54–08:57 „Es soll das Z sein, was wie bei E-Sources das E ist … Es soll auch hier hin …
 * nur bei diesen Hintergründen soll E-Sources als gesamtes Logo aufgeführt sein“): Im Kopf steht nur das App-Symbol – das Z aus dem Schriftzug
 * „zen“, gebaut wie das E von E-Sources (rote Fläche, Chromrand). Dieselbe Datei ist Favicon und Vorlage für das App-Symbol (`public/`).
 */
export function Logo({ alt }: { alt: string }) {
  return (
    <span className="logo" role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={36} height={36} />
    </span>
  );
}
