/**
 * V132 (F-231 K10d, B8): Glocke „Neuigkeiten“ – wie Trellos Glocke.
 * V304 (Doc V303 C7, Enrico 09:55 „nach Vorschlag“): daraus wird die Glocke **„Mitteilungen“ rechts in der Kopfleiste**
 * (eine Glocke, nicht zwei – die Neuigkeiten des Cockpits gehen darin auf). Oben die **Erwähnungen an mich** aus dem
 * Arbeitsstand (G2, je Person): auch selbst geschriebene, bis sie erledigt sind (Enrico 10:17); Zahl „n neu“ mit Wort.
 * Darunter die Änderungen an Beobachtetem (Gerät, wie bisher). Liste am Ort: Pfeile, Enter öffnet die Aufgabe,
 * G = gelesen, E = erledigt, Esc schließt. Unten der **Briefkasten** (C1/C2): Ordner wählen, Freigabe bestätigen;
 * die Glocke gleicht ihn beim Start, bei Fokus und jede Minute ab und übernimmt Antworten als Kommentare.
 */
import { uiLocale } from '../workspace/lang';
import { useEffect, useRef, useState, type Dispatch, type KeyboardEvent } from 'react';
import type { Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import * as Wt from '../workspace/watch';
import * as Cm from '../workspace/comments';
import * as Pn from '../workspace/plan';
import * as Db from '../workspace/dayBoards';
import * as Mb from '../workspace/mailbox';
import { meId } from '../workspace/persons';
import * as Ps from '../workspace/persons';
import { PersonBadge } from './PersonChips';

/** Person zu einem Absendernamen (ich: aus dem Profil). */
const whoOf = Ps.personOfName;
import { APP_VERSION } from '../workspace/feedback';
import { MAIL_TEXT as M, SPREAD_TEXT, WATCH_TEXT as W } from '../workspace/terms';
import { Icon } from './Icon';
import { openNote } from './SourceChips';

const when = (at: number) => {
  if (!at) return '';
  const d = new Date(at);
  const same = d.toDateString() === new Date().toDateString();
  return same ? d.toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(uiLocale(), { day: '2-digit', month: '2-digit' });
};

/** Briefkasten im Hintergrund abgleichen (Start, Fokus, jede Minute, nach Änderungen). */
function useMailbox(ws: Workspace, dispatch: Dispatch<Action> | undefined, say: (t: string) => void) {
  const [st, setSt] = useState<Mb.MailState>(Mb.mailState);
  const wsRef = useRef(ws);
  wsRef.current = ws;
  useEffect(() => {
    const on = () => setSt(Mb.mailState());
    window.addEventListener(Mb.MAILBOX_EVENT, on);
    void Mb.restoreMailbox();
    return () => window.removeEventListener(Mb.MAILBOX_EVENT, on);
  }, []);
  useEffect(() => {
    if (st.kind !== 'ok' || !dispatch) return;
    let busy = false;
    const run = async () => {
      if (busy) return;
      busy = true;
      try {
        const replies = await Mb.syncMailbox(wsRef.current, APP_VERSION);
        const fresh = Mb.applyReplies(wsRef.current, replies);
        if (fresh.added) {
          dispatch({ type: 'mailIn', replies });
          say(M.boxIn(fresh.added));
        }
      } finally {
        busy = false;
      }
    };
    void run();
    const t = window.setInterval(run, 60_000);
    window.addEventListener('focus', run);
    return () => (window.clearInterval(t), window.removeEventListener('focus', run));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st.kind]);
  // offene Erwähnungen ändern sich → bald schreiben
  const sig = st.kind === 'ok' ? JSON.stringify(Mb.mailPersons(ws).map((p) => Mb.openFor(ws, p).map((x) => x.m.cid))) : '';
  useEffect(() => {
    if (!sig) return;
    const t = window.setTimeout(() => void Mb.syncMailbox(wsRef.current, APP_VERSION), 1500);
    return () => window.clearTimeout(t);
  }, [sig]);
  return st;
}

/** V320: jeden Morgen (ab 5 Uhr, beim ersten Öffnen bzw. jede Minute geprüft) die Tagesboards von heute anlegen. */
function useDayBoards(ws: Workspace, dispatch: Dispatch<Action> | undefined, say?: (t: string) => void) {
  const wsRef = useRef(ws);
  wsRef.current = ws;
  useEffect(() => {
    if (!dispatch) return;
    const run = () => {
      const now = Date.now();
      if (!Pn.morningDue(wsRef.current, now)) return;
      // V322 (F11): leere alte Tagesboards werden dabei archiviert – mit Meldung an der Glocke
      const gone = Db.staleDayBoards(wsRef.current, Db.localDay(now)).map((v) => v.name);
      dispatch({ type: 'dayBoards', now, by: wsRef.current.profile?.name || undefined });
      if (gone.length) say?.(SPREAD_TEXT.archived(gone));
    };
    run();
    const t = window.setInterval(run, 60_000);
    return () => window.clearInterval(t);
  }, [dispatch]);
}

export function NewsBell({ ws, say, onOpen, dispatch }: { ws: Workspace; say: (t: string) => void; onOpen?: () => void; dispatch?: Dispatch<Action> }) {
  const [list, setList] = useState<Wt.NewsItem[]>(Wt.loadNews);
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const box2 = useMailbox(ws, dispatch, say);
  useDayBoards(ws, dispatch, say);
  useEffect(() => {
    const on = () => setList(Wt.loadNews());
    window.addEventListener(Wt.NEWS_EVENT, on);
    window.addEventListener('storage', on);
    return () => (window.removeEventListener(Wt.NEWS_EVENT, on), window.removeEventListener('storage', on));
  }, []);
  useEffect(() => {
    if (!open) return;
    // V282 (Regel „Fokus-Ersatz nur, wenn das Ziel fehlt“)
    window.setTimeout(() => (box.current?.querySelector<HTMLElement>('[data-news]') ?? box.current?.querySelector<HTMLElement>('button'))?.focus(), 0);
    const away = (e: MouseEvent) => !(e.target as Element)?.closest?.('.news') && setOpen(false);
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);
  const me = meId(ws);
  // V304: Erwähnungen aus dem Arbeitsstand – offen (nicht erledigt), auch selbst geschriebene
  const mentions = Cm.mentionsFor(ws, me, { name: ws.profile?.name, own: true, open: true });
  const newMentions = mentions.filter((m) => !m.seen).length;
  const claudeOpen = Mb.openFor(ws, Ps.claudeOf(ws));
  // Erwähnungen aus dem Abgleich stehen schon oben – unten nur Änderungen an Beobachtetem
  const changes = list.filter((x) => x.kind !== 'mention');
  const unread = newMentions + Wt.unreadOf(changes);
  const save = (next: Wt.NewsItem[]) => (setList(next), Wt.saveNews(next));
  const watched = Wt.watchList(ws);
  const close = () => (setOpen(false), btn.current?.focus());
  const go = (x: Wt.NewsItem) => {
    save(Wt.markRead(list, x.id));
    setOpen(false);
    openNote(x.note);
    onOpen?.();
  };
  const goMention = (m: Cm.Mention) => {
    dispatch?.({ type: 'commentSeen', id: m.note, cid: m.cid, on: true });
    setOpen(false);
    openNote(m.note);
    onOpen?.();
  };
  const seenMention = (m: Cm.Mention) => dispatch?.({ type: 'commentSeen', id: m.note, cid: m.cid, on: !m.seen });
  const doneMention = (m: Cm.Mention, el?: HTMLElement | null) => {
    if (!dispatch) return;
    // Fokus bleibt in der Liste: nächste Zeile, sonst vorige
    const all = [...(box.current?.querySelectorAll<HTMLElement>('[data-news]') ?? [])];
    const k = el ? all.indexOf(el) : -1;
    dispatch({ type: 'commentDone', id: m.note, cid: m.cid, on: true });
    say(M.doneSaid(m.title));
    window.setTimeout(() => (all[k + 1] ?? all[k - 1] ?? btn.current)?.focus(), 0);
  };
  const onKey = (e: KeyboardEvent<HTMLElement>, x?: Wt.NewsItem, m?: Cm.Mention) => {
    if (e.key === 'Escape') return void (e.preventDefault(), e.stopPropagation(), close());
    const all = [...(box.current?.querySelectorAll<HTMLElement>('[data-news]') ?? [])];
    const k = all.indexOf(e.currentTarget as HTMLElement);
    const to = e.key === 'ArrowDown' ? all[k + 1] : e.key === 'ArrowUp' ? all[k - 1] : e.key === 'Home' ? all[0] : e.key === 'End' ? all[all.length - 1] : undefined;
    if (to) return void (e.preventDefault(), to.focus());
    if (m && /^[gGrR]$/.test(e.key)) /* V306: R/D für die englische Oberfläche */ return void (e.preventDefault(), seenMention(m));
    if (m && /^[eEdD]$/.test(e.key)) return void (e.preventDefault(), doneMention(m, e.currentTarget as HTMLElement));
    if (x && (e.key === 'Delete' || e.key === 'Backspace')) {
      e.preventDefault();
      save(Wt.dropNews(list, x.id));
      (all[k + 1] ?? all[k - 1])?.focus();
    }
  };
  const allSeen = () => {
    if (newMentions) dispatch?.({ type: 'mentionsAllSeen' });
    save(Wt.markRead(list));
    say(M.allSeenSaid);
  };
  const tryBox = (fn: () => Promise<unknown>) => void fn().catch(() => undefined);
  return (
    <span className="news">
      <button
        ref={btn}
        type="button"
        className={`tb-bell news__bell${unread ? ' has-news' : ''}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={M.label(unread, mentions.length)}
        title={`${M.hint}\n${M.label(unread, mentions.length)}`}
        onClick={() => setOpen(!open)}
      >
        <Icon name="bell" />
        {/* „n neu“ mit Wort, nicht nur Farbe oder Zahl */}
        {unread > 0 && <span className="news__count" aria-hidden="true">{M.count(unread)}</span>}
      </button>
      {open && (
        <div ref={box} className="news__panel" role="dialog" aria-label={M.bell} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), close())}>
          <div className="news__head">
            <strong>{M.bell}</strong>
            <button type="button" className="help__run" disabled={!unread} onClick={allSeen}>
              {M.allSeen}
            </button>
          </div>
          <p className="lc__muted news__foot">{M.keys}</p>
          <h3 className="news__sub">{M.mentions}</h3>
          {mentions.length ? (
            <ul className="news__list">
              {mentions.map((m) => (
                <li key={`${m.note}·${m.cid}`} className={m.seen ? 'is-read' : undefined}>
                  <button type="button" data-news className="news__item" title={M.open(m.title)} onClick={() => goMention(m)} onKeyDown={(e) => onKey(e, undefined, m)}>
                    <span className="news__what">
                      {/* V305 (Enrico 11:24): Kennzeichen des Absenders statt „@“ */}
                      <PersonBadge person={whoOf(ws, m.by)} size={18} /> {M.from(m.by)}
                      {!m.seen && <span className="news__new"> · {M.count(1)}</span>}
                    </span>
                    <span className="news__title">{m.title}</span>
                    {m.text && <span className="news__text">{m.text.length > 140 ? `${m.text.slice(0, 139)}…` : m.text}</span>}
                    <span className="news__at lc__muted">{when(m.at)}</span>
                  </button>
                  <span className="news__acts">
                    <button type="button" className="help__run news__act" aria-pressed={m.seen} title={M.seenHint(m.title)} onClick={() => seenMention(m)}>
                      {m.seen ? M.unseen : M.seen}
                    </button>
                    <button type="button" className="help__run news__act" title={M.doneHint(m.title)} onClick={(e) => doneMention(m, (e.currentTarget.closest('li')?.querySelector('[data-news]') as HTMLElement) ?? null)}>
                      <Icon name="check" size={11} className="icon icon--inline" /> {M.done}
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="lc__muted news__empty">{M.emptyMentions}</p>
          )}
          {/* V310 (Vorschlag d): was noch bei Claude liegt – nur ansehen und öffnen, Gelesen/Erledigt gehören Claude */}
          <h3 className="news__sub" title={M.claudeOpenHint}>
            {M.claudeOpen(claudeOpen.length)}
          </h3>
          {claudeOpen.length ? (
            <ul className="news__list news__list--claude">
              {claudeOpen.map(({ m, art }) => (
                <li key={`c·${m.note}·${m.cid}`}>
                  <button type="button" data-news className="news__item" title={M.open(m.title)} onClick={() => (setOpen(false), openNote(m.note), onOpen?.())} onKeyDown={(e) => onKey(e)}>
                    <span className="news__what">
                      <PersonBadge person={whoOf(ws, m.by)} size={18} /> {M.from(m.by)} <span className="lc__muted">· {M.claudeArt(art)}</span>
                    </span>
                    <span className="news__title">{m.title}</span>
                    {m.text && <span className="news__text">{m.text.length > 140 ? `${m.text.slice(0, 139)}…` : m.text}</span>}
                    <span className="news__at lc__muted">{when(m.at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="lc__muted news__empty">{M.claudeNone}</p>
          )}
          <h3 className="news__sub">{M.changes}</h3>
          {changes.length ? (
            <ul className="news__list">
              {changes.map((x) => (
                <li key={x.id} className={x.read ? 'is-read' : undefined}>
                  <button type="button" data-news className="news__item" title={W.open(x.title)} onClick={() => go(x)} onKeyDown={(e) => onKey(e, x)}>
                    <span className="news__what">
                      {W.kind[x.kind](x.by)}
                      {x.via && <span className="lc__muted"> · {W.via[x.via]}{x.where ? ` „${x.where}“` : ''}</span>}
                    </span>
                    <span className="news__title">{x.title}</span>
                    {x.text && <span className="news__text">{x.text}</span>}
                    <span className="news__at lc__muted">{when(x.at)}</span>
                  </button>
                  <button type="button" className="news__x" aria-label={W.remove(x.title)} onClick={() => save(Wt.dropNews(list, x.id))}>
                    <Icon name="close" size={11} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="lc__muted news__empty">{W.empty}</p>
          )}
          <p className="lc__muted news__foot">
            {W.watchList(watched.cards.length, watched.cols.length, watched.boards.length)} {W.noSync}
          </p>
          {/* V304 (C1/C2): Briefkasten */}
          <div className="news__box" title={M.boxHint}>
            <h3 className="news__sub">{M.box}</h3>
            {box2.kind === 'unsupported' && <p className="lc__muted news__foot">{M.boxUnsupported}</p>}
            {box2.kind === 'none' && (
              <p className="news__foot">
                {M.boxNone}{' '}
                <button type="button" className="help__run" title={M.boxHint} onClick={() => tryBox(() => Mb.connectMailbox(true))}>
                  {M.boxPick}
                </button>
              </p>
            )}
            {box2.kind === 'ask' && (
              <p className="news__foot">
                {M.boxAsk(box2.name)}{' '}
                <button type="button" className="help__run lc__primary" onClick={() => tryBox(() => Mb.connectMailbox())}>
                  {M.boxAllow}
                </button>
              </p>
            )}
            {box2.kind === 'ok' && box2.auto && <p className="news__foot">{box2.error ? M.boxError(box2.error) : M.boxAuto(box2.at)}</p>}
            {box2.kind === 'ok' && !box2.auto && (
              <p className="news__foot">
                {box2.error ? M.boxError(box2.error) : M.boxOk(box2.name, box2.at)}{' '}
                <button type="button" className="help__run" onClick={() => tryBox(() => Mb.connectMailbox(true))}>
                  {M.boxOther}
                </button>{' '}
                <button type="button" className="help__run" onClick={() => tryBox(() => Mb.forgetMailbox())}>
                  {M.boxForget}
                </button>
              </p>
            )}
          </div>
        </div>
      )}
    </span>
  );
}
