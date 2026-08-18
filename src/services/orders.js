// Order read/write logic for the student app.
// The order documents themselves are the single source of truth for counts.
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  doc,
  getDoc
} from 'firebase/firestore';
import { db } from '../firebase/firebase.js';
import { RESTAURANT_ID } from './restaurant.js';

const ordersCollection = () =>
  collection(db, 'restaurants', RESTAURANT_ID, 'orders');

export const HOSTELS = ['Aryabhatta Hostel', 'BH-1', 'BH-2', 'BH-3', 'Other'];

export const STATUSES = [
  'Pending',
  'Accepted',
  'Preparing',
  'Ready',
  'Delivered',
  'Cancelled'
];

/**
 * Subscribe to every order for the group, newest first.
 */
export function subscribeToOrders(onData, onError) {
  const q = query(ordersCollection(), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(orders);
    },
    (err) => {
      console.error('subscribeToOrders error:', err);
      onError?.(err);
    }
  );
}

/**
 * Create a new student order. Status is always forced to "Pending" —
 * students cannot submit any other status (also enforced server-side
 * by Firestore rules).
 */
export async function submitOrder({ studentName, hostel, roomNumber, phone, orderDetails }) {
  const payload = {
    studentName: studentName.trim(),
    hostel,
    roomNumber: roomNumber.trim(),
    phone: phone.trim(),
    orderDetails: orderDetails.trim(),
    status: 'Pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  const ref = await addDoc(ordersCollection(), payload);
  return ref.id;
}

export async function getOrder(orderId) {
  const snap = await getDoc(doc(db, 'restaurants', RESTAURANT_ID, 'orders', orderId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

/** Count only orders that count toward the group target (not cancelled). */
export function countValidOrders(orders) {
  return orders.filter((o) => o.status !== 'Cancelled').length;
}

/** Group valid orders by hostel for the breakdown panel. */
export function ordersByHostel(orders) {
  const counts = Object.fromEntries(HOSTELS.map((h) => [h, 0]));
  for (const o of orders) {
    if (o.status === 'Cancelled') continue;
    if (counts[o.hostel] === undefined) counts.Other += 1;
    else counts[o.hostel] += 1;
  }
  return counts;
}
