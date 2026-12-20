export type MultiTabEvent =
  | { type: 'TX_UPDATED' }
  | { type: 'AUTH_LOGOUT' }
  | { type: 'SPLIT_DRAFT_UPDATED'; updatedAt: number }
  | { type: 'DB_VERSION_CHANGE' };

const CHANNEL_NAME = 'miskino.multitab.sync';

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
  }
  return channel;
}

export function broadcastMultiTabEvent(event: MultiTabEvent): void {
  try {
    getChannel()?.postMessage(event);
  } catch {
    // ignore channel errors
  }
}

export function subscribeMultiTabEvents(handler: (event: MultiTabEvent) => void): () => void {
  const ch = getChannel();
  if (!ch) return () => {};
  const listener = (e: MessageEvent<MultiTabEvent>) => {
    if (e.data && typeof e.data.type === 'string') {
      handler(e.data);
    }
  };
  ch.addEventListener('message', listener);
  return () => ch.removeEventListener('message', listener);
}
