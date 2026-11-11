import { doc, getDocFromServer, increment, updateDoc, type UpdateData } from 'firebase/firestore';
import { db } from '../firebase';
import type { Invite, InviteResponse } from '../lib/model';

const TOKEN_KEY = 'kr.invite';

/**
 * Admin "Preview as guest" links carry ?preview=1. For the rest of that browser tab the
 * visit is not remembered and not counted as the guest opening their invitation.
 */
export function isPreview(): boolean {
  try {
    if (new URLSearchParams(window.location.search).has('preview')) sessionStorage.setItem('kr.preview', '1');
    return sessionStorage.getItem('kr.preview') === '1';
  } catch {
    return false;
  }
}

export function forgetToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode */
  }
}

export function rememberToken(token: string) {
  if (token === DEMO_TOKEN || isPreview()) return;
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* private mode */
  }
}

export function rememberedToken(): string | null {
  if (isPreview()) return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

/** /i/demo previews the invite and RSVP flow without touching real data. */
export const DEMO_TOKEN = 'demo';
const demoInvite = (): Invite => ({
  token: DEMO_TOKEN,
  householdKey: 'demo',
  householdName: 'The Martin family',
  guests: [
    { id: 'demo-a', name: 'Camille Martin' },
    { id: 'demo-b', name: 'Hugo Martin' },
    { id: 'demo-c', name: 'Léa Martin' },
  ],
  plusOneAllowed: true,
  createdAt: 0,
  response: null,
});

/** Answers sent from this tab, so every page shows them at once (the demo's included). */
const sentHere = new Map<string, InviteResponse>();

function withSent(invite: Invite): Invite {
  const mine = sentHere.get(invite.token);
  return mine && (invite.response?.submittedAt ?? 0) < mine.submittedAt ? { ...invite, response: mine } : invite;
}

export async function fetchInvite(token: string): Promise<Invite | null> {
  if (token === DEMO_TOKEN) return withSent(demoInvite());
  if (!/^[A-Za-z0-9]{6,40}$/.test(token)) return null;
  const snap = await getDocFromServer(doc(db, 'invites', token));
  return snap.exists() ? withSent({ ...(snap.data() as Invite), token }) : null;
}

/** Note that the guest opened their link (shown to the couple in /admin). */
export async function markOpened(invite: Invite) {
  if (invite.token === DEMO_TOKEN || isPreview()) return;
  const patch: UpdateData<Invite> = { openCount: increment(1) };
  if (!invite.openedAt) patch.openedAt = Date.now();
  try {
    await updateDoc(doc(db, 'invites', invite.token), patch);
  } catch {
    /* not critical */
  }
}

export async function submitResponse(token: string, response: InviteResponse) {
  if (token === DEMO_TOKEN) {
    // The demo pretends to save, with a realistic network delay.
    await new Promise<void>((r) => setTimeout(r, 700));
  } else {
    // Firestore queues a write it can't deliver and never settles; treat a long wait as a failure
    // so the guest sees an error instead of an endless "Sending…".
    await Promise.race([
      updateDoc(doc(db, 'invites', token), { response }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 15000)),
    ]);
  }
  sentHere.set(token, response);
}

// Record preview mode as soon as the site loads, before the ?preview flag is navigated away.
isPreview();
