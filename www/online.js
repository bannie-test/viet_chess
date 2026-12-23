// Talks to the room server (supabase/migrations). A room is always read through its functions; the
// Realtime channel only says that there is something new. Without the channel the room is read more often.

import { ONLINE } from './config.js';

const TIMEOUT = 10000;
const HEARTBEAT = 25000;
const POLL_CONNECTED = 10000; // also tells the server that this player is still here
const POLL_ALONE = 2000;

// Throws when the server cannot be reached. What the server refuses comes back as { error }.
async function call(name, args) {
  const response = await fetch(`${ONLINE.url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: ONLINE.key, 'content-type': 'application/json' },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response.json();
}

export const createRoom = (color, minutes, increment) => call('create_room', { color, minutes, increment });
export const joinRoom = (code) => call('join_room', { code });

export class Room {
  // onView(view) gets what the server knows, never older than the last time; onGone() when the room is
  // no longer there; onConnection(connected) when requests start or stop getting through
  constructor({ id, token }, { onView, onGone, onConnection }) {
    this.seat = { id, token };
    this.onView = onView;
    this.onGone = onGone;
    this.onConnection = onConnection;
    this.version = 0;
    this.connected = true;
    this.live = false; // the channel is open
    this.closed = false;
    this.timer = 0;
    this.listen();
    this.refresh();
  }

  async act(action, more = {}) {
    try {
      const view = await call('room', { ...this.seat, action, ...more });
      if (this.closed) return;
      this.connect(true);
      if (view.error) { this.close(); this.onGone(); return; }
      if (view.version < this.version) return; // overtaken by a newer reply
      this.version = view.version;
      this.onView(view);
    } catch (err) {
      if (this.closed) return;
      console.info('The room server did not answer:', err.message);
      this.connect(false);
    }
  }

  connect(connected) {
    if (connected === this.connected) return;
    this.connected = connected;
    this.onConnection(connected);
  }

  async refresh() {
    clearTimeout(this.timer);
    if (this.refreshing) { this.again = true; return; }
    this.refreshing = true;
    this.again = false;
    await this.act(null);
    this.refreshing = false;
    if (this.closed) return;
    if (this.again) this.refresh();
    else this.timer = setTimeout(() => this.refresh(), this.live && this.connected ? POLL_CONNECTED : POLL_ALONE);
  }

  // The few messages of the Realtime protocol that are needed to listen to one channel.
  listen() {
    if (this.closed) return;
    const topic = `realtime:${this.seat.id}`;
    let ref = 0;
    let beat = 0;
    let answered = true;
    const socket = this.socket = new WebSocket(`${ONLINE.url.replace('http', 'ws')}/realtime/v1/websocket?apikey=${ONLINE.key}&vsn=1.0.0`);
    const send = (channel, event, payload) => socket.send(JSON.stringify({ topic: channel, event, payload, ref: String(++ref), join_ref: '1' }));
    socket.onopen = () => {
      send(topic, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { enabled: false }, postgres_changes: [], private: false } });
      beat = setInterval(() => {
        if (!answered) { socket.close(); return; }
        answered = false;
        send('phoenix', 'heartbeat', {});
      }, HEARTBEAT);
    };
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.topic === 'phoenix') answered = true;
      if (message.topic !== topic) return;
      if (message.event === 'phx_reply' && message.payload.status === 'ok' && !this.live) {
        this.live = true;
        this.refresh(); // for what happened before the channel was open
      } else if (message.event === 'phx_error' || message.event === 'phx_close' || message.payload?.status === 'error') {
        socket.close();
      } else if (message.event === 'broadcast' && !(message.payload.payload?.version <= this.version)) {
        this.refresh();
      }
    };
    socket.onclose = () => {
      clearInterval(beat);
      this.live = false;
      if (this.closed) return;
      this.refresh(); // starts reading more often
      this.relisten = setTimeout(() => this.listen(), 5000);
    };
  }

  close() {
    this.closed = true;
    clearTimeout(this.timer);
    clearTimeout(this.relisten);
    this.socket.close();
  }
}
