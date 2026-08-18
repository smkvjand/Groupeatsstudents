# GroupEats — Student App (IIITM Gwalior)

Student-facing web app for GroupEats. Students at IIITM Gwalior join the live
Udupi Kitchen group order; once the group reaches **10 orders**, Udupi Kitchen
provides free delivery to campus. Built with vanilla JS + Vite + Firebase
(Auth + Firestore) — no backend server required.

This app is one half of a two-project system. It shares a Firebase project
and Firestore database with the companion **restaurant** app
(`iiitm-groupeats-restaurant`), which restaurant staff use to manage orders.

## 1. What it does

- Shows the live group-order count (`X / 10`) with a progress bar, updated in
  real time via Firestore `onSnapshot()` — no page refresh needed.
- Lets a student **Join Group Order** through a validated modal form
  (name, hostel, room number, phone, order details).
- Shows a hostel-by-hostel breakdown of orders.
- Shows the student their own submitted orders and live status
  (Pending → Accepted → Preparing → Ready → Delivered, or Cancelled).
- Displays dynamic "free delivery" messaging as the count approaches 10.

Students never authenticate — anyone with the link can view the group order
and submit one. They cannot change order status or restaurant settings; that
is enforced by Firestore Security Rules, not by the UI.

## 2. Installation

```bash
npm install
```

## 3. Firebase setup

1. Go to the [Firebase Console](https://console.firebase.google.com) and
   create a project (e.g. `groupeats-iiitm`), or reuse the same project as
   the restaurant app — **both apps must point at the same project.**
2. In the project, add a **Web App** and copy the generated config values.
3. Enable **Cloud Firestore** (see below) and **Authentication** (the
   student app itself doesn't require Auth, but the restaurant app does, and
   they share the project).

## 4. Firestore setup

Create the database in **production mode**. Data model used by both apps:

```
restaurants/
  udipi-kitchen/
    name, targetOrders, active, deliveryUnlocked, createdAt, updatedAt
    orders/
      {orderId}/
        studentName, hostel, roomNumber, phone, orderDetails,
        status, createdAt, updatedAt
    adjustments/
      {adjustmentId}/   (manual count adjustments — restaurant only)
```

Seed the initial restaurant document once (via the restaurant app's
dashboard, or manually in the Firebase Console):

```json
{
  "name": "Udupi Kitchen",
  "targetOrders": 10,
  "active": true,
  "deliveryUnlocked": false
}
```

Order counts are **never** stored as a separate manually-edited number by
default — the actual `orders` documents are the source of truth. The count
shown to students is always computed by counting non-cancelled order
documents live.

## 5. Authentication setup

Not required for this app. (The restaurant app uses Firebase
Email/Password Authentication — see its own README.)

## 6. Environment variables

Copy `.env.example` to `.env` and fill in your Firebase web config:

```bash
cp .env.example .env
```

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

**Note:** a Firebase web API key is not a secret — it identifies your
Firebase project to Firebase's servers, similar to a public client ID.
Putting it in `.env` (git-ignored) is good practice for keeping config out
of source history and easy to change per-environment, but it is **not**
what secures your data. Real security comes from **Firestore Security
Rules** and **Firebase Authentication**, both described below. Never commit
`.env`, and never include a Firebase service-account JSON or Admin SDK
credentials in this (or any) frontend project.

## 7. Firestore security rules

Deploy the rules in [`firestore.rules`](./firestore.rules) (identical rules
file also lives in the restaurant repo — deploy either copy, they must match
the same rules for the one shared project):

```bash
firebase deploy --only firestore:rules
```

Summary of what the rules enforce:

- Anyone can **read** restaurant info and orders (needed for public group
  counts and hostel breakdowns).
- Anyone can **create** an order, but only with `status: "Pending"` and all
  required fields present — a student cannot set any other status or write
  restaurant-only fields.
- Only an **authenticated restaurant-staff user** can update/delete orders,
  change order status, or write restaurant settings and manual adjustments.
- No rule ever uses `allow read, write: if true;`.

## 8. Local development

```bash
npm run dev
```

Visit the printed local URL (typically `http://localhost:5173`).

## 9. Production build

```bash
npm run build
```

Output goes to `dist/`.

## 10. GitHub deployment

Push this folder as its own repository, e.g. `iiitm-groupeats-student`.
**Do not commit** `.env`, any service-account JSON, private keys, passwords,
tokens, or API secrets — `.gitignore` already excludes `.env`, `dist/`, and
`node_modules/`.

## 11. Cloudflare Pages deployment

1. Create a new Cloudflare Pages project connected to the
   `iiitm-groupeats-student` GitHub repository.
2. Build settings:
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
3. Under **Settings → Environment variables**, add the same
   `VITE_FIREBASE_*` values from your `.env` — set them in Cloudflare Pages,
   **not** in the repository.
4. Deploy. Cloudflare will rebuild automatically on every push.

## 12. Custom domain setup

Once both Cloudflare Pages projects (student + restaurant) are live, attach
separate subdomains to each in **Cloudflare Pages → Custom domains**, e.g.:

```
students.example.com    → iiitm-groupeats-student
restaurant.example.com  → iiitm-groupeats-restaurant
```

Both continue to read/write the same Firebase project regardless of domain.
