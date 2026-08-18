// Read-only access to the Udupi Kitchen restaurant document for the
// student app. Students never write to this document directly.
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/firebase.js';

export const RESTAURANT_ID = 'udipi-kitchen';

/**
 * Subscribe to the restaurant's live settings document
 * (name, targetOrders, active, deliveryUnlocked, ...).
 * @param {(data: object|null) => void} onData
 * @param {(err: Error) => void} onError
 * @returns {() => void} unsubscribe function
 */
export function subscribeToRestaurant(onData, onError) {
  const ref = doc(db, 'restaurants', RESTAURANT_ID);
  return onSnapshot(
    ref,
    (snap) => {
      onData(snap.exists() ? { id: snap.id, ...snap.data() } : null);
    },
    (err) => {
      console.error('subscribeToRestaurant error:', err);
      onError?.(err);
    }
  );
}
