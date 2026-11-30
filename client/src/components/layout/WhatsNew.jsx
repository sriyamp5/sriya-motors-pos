import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { api } from '@/api/client.js';
import { Button, Modal, Loader, EmptyState } from '@/components/ui/index.js';
import { formatDate } from '@/lib/format.js';

/**
 * "What's new": the release notes written on GitHub → Releases, shown to the
 * users. Opens by itself once after the system is updated to a new version
 * (remembered per computer/browser), and any time from the version in the
 * sidebar or Settings → Updates.
 */

const SEEN_KEY = 'sriya-pos-whats-new-seen';
const OPEN_EVENT = 'sm:open-whats-new';

const readSeen = () => {
  try {
    return localStorage.getItem(SEEN_KEY);
  } catch {
    return null;
  }
};
const markSeen = (version) => {
  try {
    localStorage.setItem(SEEN_KEY, version);
  } catch {
    // Private window or blocked storage: the window may show again, nothing else breaks.
  }
};

/** Opens the "What's new" window from anywhere (sidebar, Settings). */
export const openWhatsNew = () => window.dispatchEvent(new CustomEvent(OPEN_EVENT));

/* ---- Notes text: the simple Markdown GitHub uses, shown as plain React (no HTML from outside). ---- */

function inline(text) {
  // [text](link) → text; **bold**; `code`
  const clean = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  return clean.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (/^`[^`]+`$/.test(part)) return <code key={i}>{part.slice(1, -1)}</code>;
    return part;
  });
}

function Notes({ text }) {
  const blocks = [];
  let list = null;
  const lines = text
    .split(/\r?\n/)
    // Lines GitHub adds by itself that mean nothing to the shop.
    .filter((l) => !/^\s*\*\*Full Changelog\*\*/i.test(l) && !/^\s*##?\s*New Contributors/i.test(l))
    // "… by @name in https://github.com/…/pull/3" at the end of generated lines.
    .map((l) => l.replace(/\s+by @[\w-]+(\s+in\s+\S+)?\s*$/, '').replace(/\s+in https:\/\/\S+\s*$/, ''));

  for (const raw of lines) {
    const line = raw.trim();
    const bullet = line.match(/^[-*+]\s+(.*)$/);
    if (bullet) {
      list ??= [];
      list.push(bullet[1]);
      continue;
    }
    if (list) {
      blocks.push({ type: 'list', items: list });
      list = null;
    }
    if (!line) continue;
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    blocks.push(heading ? { type: 'heading', text: heading[1] } : { type: 'text', text: line });
  }
  if (list) blocks.push({ type: 'list', items: list });

  if (!blocks.length) return <p className="muted small">No details were written for this version.</p>;
  return (
    <div className="whats-new-notes">
      {blocks.map((b, i) =>
        b.type === 'heading' ? (
          <h4 key={i}>{inline(b.text)}</h4>
        ) : b.type === 'list' ? (
          <ul key={i}>
            {b.items.map((item, j) => (
              <li key={j}>{inline(item)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{inline(b.text)}</p>
        ),
      )}
    </div>
  );
}

/** Put once in the app layout. */
export function WhatsNew() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = () =>
    api
      .get('/system/release-notes')
      .then((result) => {
        setData(result);
        setError(null);
        return result;
      })
      .catch((e) => {
        setError(e.message);
        return null;
      });

  // After an update: open once, but only when notes for this version have been published.
  useEffect(() => {
    let active = true;
    load().then((result) => {
      if (!active || !result) return;
      const current = result.releases.find((r) => r.version === result.version);
      if (current && readSeen() !== result.version) setOpen(true);
    });
    const onOpen = () => {
      setOpen(true);
      load();
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      active = false;
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  const close = () => {
    if (data?.releases.some((r) => r.version === data.version)) markSeen(data.version);
    setOpen(false);
  };

  const releases = data?.releases ?? [];
  return (
    <Modal
      open={open}
      onClose={close}
      title="What's new"
      description={data ? `You are using version ${data.version}` : undefined}
      size="md"
      footer={
        <Button variant="primary" onClick={close}>
          Got it
        </Button>
      }
    >
      {!data && !error ? (
        <Loader />
      ) : !releases.length ? (
        <EmptyState
          icon={Sparkles}
          title="No update notes yet"
          message={
            data?.available === false || error
              ? 'The notes could not be loaded. They are shown when the internet is available.'
              : 'Notes about new features and fixes appear here after each update.'
          }
        />
      ) : (
        <div className="whats-new">
          {releases.map((r, i) => (
            <section key={r.version} className={i === 0 ? 'whats-new-release latest' : 'whats-new-release'}>
              <div className="whats-new-head">
                <strong>Version {r.version}</strong>
                {r.title && r.title.replace(/^v/i, '') !== r.version && <span>{r.title}</span>}
                {r.date && <span className="muted small">{formatDate(r.date)}</span>}
              </div>
              <Notes text={r.notes} />
            </section>
          ))}
        </div>
      )}
    </Modal>
  );
}
