import { useState, type MouseEvent, type ReactNode } from 'react';
import type { Notification as Notice } from '../../api';
import Icon from '../../components/Icon';
import { DEMO } from '../../config';
import { ago, money } from '../../lib/format';
import { isIOS, isStandalone, pushSupported } from './push';
import type { useNotifications } from './useNotifications';

function describe(n: Notice): [string, ReactNode] {
  const t = <b>{n.listing_title || 'an item'}</b>, who = n.actor_name || 'Someone';
  switch (n.kind) {
    case 'offer': return ['tag', <>{who} offered {money(n.amount)} on {t}</>];
    case 'comment': return ['chat', <>{who} commented on {t}</>];
    case 'reply': return ['chat', <>The seller replied on {t}</>];
    case 'outbid': return ['up', <>New higher offer ({money(n.amount)}) on {t}</>];
    case 'status': return ['box', <>{t} is now {n.detail || 'updated'}</>];
    case 'extended': return ['calendar', <>The offer deadline for {t} was extended to {n.detail || 'later'}</>];
    case 'reminder': return ['clock', <>About 2 hours left to offer on {t}{n.amount != null && `. Top offer is ${money(n.amount)}`}</>];
    case 'closed': return ['flag', <>Offers closed on {t}. {n.amount != null ? `Top offer: ${money(n.amount)} by ${who}. Time to pick a buyer.` : 'No offers yet. You can extend the deadline.'}</>];
    default: return ['bell', <>Update on {t}</>];
  }
}

function PushRow({ on, busy, toggle }: { on: boolean; busy: boolean; toggle: (on: boolean) => void }) {
  if (DEMO) return null;
  if (pushSupported && Notification.permission === 'denied')
    return <div className="push-row">Notifications are blocked for Squirl in your {isIOS ? 'iPhone Settings, then Notifications, then Squirl' : 'browser site settings'}. Turn them back on there to get alerts.</div>;
  if (pushSupported && on)
    return <div className="push-row">Push alerts are on for this device. <button className="lnk" disabled={busy} onClick={() => toggle(false)}>Turn off</button></div>;
  if (pushSupported)
    return <div className="push-row">Get an alert on this device when there's news about your items.<br /><button className="btn" disabled={busy} onClick={() => toggle(true)}>Turn on push alerts</button></div>;
  if (isIOS && !isStandalone)
    return <div className="push-row">Want alerts on your iPhone? In Safari tap <b>Share</b>, then <b>Add to Home Screen</b>, open Squirl from your home screen, sign in, and tap the bell here to turn alerts on.</div>;
  return null;
}

interface Props {
  notifications: ReturnType<typeof useNotifications>;
  open: boolean;
  onToggle: () => void;
  onSelect: (listingId: string) => void;
}

export default function NotificationBell({ notifications, open, onToggle, onSelect }: Props) {
  const { items, load, markRead, pushOn, pushBusy, togglePush } = notifications;
  // Entries that were unread when the panel opened stay highlighted until it closes.
  const [highlight, setHighlight] = useState<Set<string>>(new Set());
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const isUnread = (n: Notice) => !n.read_at && !seen.has(n.id);
  const unread = items.filter(isUnread).length;

  async function toggle(e: MouseEvent) {
    e.stopPropagation();
    onToggle();
    if (open) return;
    const fresh = (await load()).filter(isUnread).map(n => n.id);
    setHighlight(new Set(fresh));
    if (fresh.length) {
      setSeen(s => new Set([...s, ...fresh]));
      await markRead();
    }
  }

  return (
    <>
      <button className="iconbtn" aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'} aria-expanded={open} onClick={toggle}>
        <Icon name="bell" />{unread > 0 && <span className="badgecount">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="notifs" role="dialog" aria-label="Notifications" onClick={e => e.stopPropagation()}>
          <h4>Notifications</h4>
          <PushRow on={pushOn} busy={pushBusy} toggle={togglePush} />
          {items.length === 0 && <div className="n-empty">Nothing yet. You'll get updates here when someone comments or offers on your items, the seller replies, a higher offer comes in, or an item you commented on is reserved or sold.</div>}
          {items.map(n => {
            const [icon, text] = describe(n);
            return (
              <button key={n.id} className={highlight.has(n.id) ? 'n-item unread' : 'n-item'} onClick={() => n.listing_id && onSelect(n.listing_id)}>
                <span className="n-ic"><Icon name={icon as string} /></span><span>{text}<small>{ago(n.created_at)}</small></span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
