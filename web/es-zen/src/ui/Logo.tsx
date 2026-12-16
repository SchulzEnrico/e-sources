/** A353 (F-282): Logo wie E-Sources – je eine Fassung für dunkel und hell, CSS zeigt die passende. */
import dark from '../assets/es-zen-logo.svg';
import light from '../assets/es-zen-logo-light.svg';

export function Logo({ alt }: { alt: string }) {
  return (
    <span className="logo" role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <img src={dark} alt="" className="logo__dark" /><img src={light} alt="" className="logo__light" />
    </span>
  );
}
