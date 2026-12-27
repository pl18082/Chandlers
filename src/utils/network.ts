import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import type { ClientMessage, GameState, HostMessage } from '../types';
import { getDb } from './firebase';

const COLLECTION = 'chandlersRooms';
const ROOM_TTL_MS = 30 * 24 * 60 * 60_000; // 30 days

interface ActionDoc {
  senderId: string;
  msg: ClientMessage;
  createdAt: number;
}

interface RoomDoc {
  state: GameState;
  updatedAt: number;
  expireAt: Timestamp;
}

export interface RoomConnection {
  roomCode: string;
  isHost: boolean;
  sendToHost: (msg: ClientMessage) => void;
  broadcastState: (msg: HostMessage) => void;
  sendToPeer: (msg: HostMessage, peerId: string) => void;
  getPeerCount: () => number;
  leave: () => void;
}

export interface RoomCallbacks {
  onHostMessage?: (msg: HostMessage, peerId: string) => void;
  onClientMessage?: (msg: ClientMessage, peerId: string) => void;
  onPeerJoin?: (peerId: string) => void;
  onPeerLeave?: (peerId: string) => void;
}

export function connectToRoom(
  roomCode: string,
  isHost: boolean,
  callbacks: RoomCallbacks,
): RoomConnection {
  const db = getDb();
  const normalized = roomCode.trim().toUpperCase();
  const roomRef = doc(db, COLLECTION, normalized);
  const actionsCol = collection(db, COLLECTION, normalized, 'actions');
  const myPeerId =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 12);

  let closed = false;
  const knownPeers = new Set<string>();
  const unsubs: Unsubscribe[] = [];

  if (isHost) {
    const unsubActions = onSnapshot(actionsCol, (snapshot) => {
      if (closed) return;
      for (const change of snapshot.docChanges()) {
        if (change.type !== 'added') continue;
        const data = change.doc.data() as Partial<ActionDoc>;
        if (data.senderId && data.msg) {
          if (!knownPeers.has(data.senderId)) {
            knownPeers.add(data.senderId);
            callbacks.onPeerJoin?.(data.senderId);
          }
          callbacks.onClientMessage?.(data.msg, data.senderId);
        }
        void deleteDoc(change.doc.ref).catch(() => {});
      }
    });
    unsubs.push(unsubActions);
  } else {
    const unsubRoom = onSnapshot(roomRef, (snapshot) => {
      if (closed || !snapshot.exists()) return;
      const data = snapshot.data() as Partial<RoomDoc>;
      if (!data.state) return;
      if (!knownPeers.has('host')) {
        knownPeers.add('host');
        callbacks.onPeerJoin?.('host');
      }
      callbacks.onHostMessage?.({ type: 'state', state: data.state }, 'host');
    });
    unsubs.push(unsubRoom);
  }

  return {
    roomCode: normalized,
    isHost,
    sendToHost: (msg) => {
      if (closed) return;
      const payload: ActionDoc = {
        senderId: myPeerId,
        msg,
        createdAt: Date.now(),
      };
      void addDoc(actionsCol, payload).catch(() => {});
    },
    broadcastState: (msg) => {
      if (closed || msg.type !== 'state') return;
      const now = Date.now();
      const payload: RoomDoc = {
        state: msg.state,
        updatedAt: now,
        expireAt: Timestamp.fromMillis(now + ROOM_TTL_MS),
      };
      void setDoc(roomRef, payload).catch(() => {});
    },
    sendToPeer: (msg, _peerId) => {
      if (closed || msg.type !== 'state') return;
      const now = Date.now();
      const payload: RoomDoc = {
        state: msg.state,
        updatedAt: now,
        expireAt: Timestamp.fromMillis(now + ROOM_TTL_MS),
      };
      void setDoc(roomRef, payload).catch(() => {});
    },
    getPeerCount: () => knownPeers.size,
    leave: () => {
      closed = true;
      for (const unsub of unsubs) unsub();
      unsubs.length = 0;
    },
  };
}
