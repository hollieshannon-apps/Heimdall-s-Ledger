# Heimdall — The Family House Ledger

This is the standalone version of the app: its own web address, no Claude account
needed to use it, works forever independent of any conversation. Getting it live
takes about 20–30 minutes the first time, entirely through web dashboards — no
coding required for setup, just careful copy-pasting.

You'll create two free accounts (Firebase, for the shared data) and use one paid
one you may already have in mind (Anthropic, for the two AI features — pantry
photo scanning and the tale generator). Hosting is free on Vercel.

---

## Part 1 — Firebase (the shared ledger's storage)

1. Go to **console.firebase.google.com** and sign in with any Google account.
2. **Add project** → name it anything (e.g. "heimdall-ledger") → you can decline
   Google Analytics, it isn't needed → **Create project**.
3. In the left sidebar: **Build → Firestore Database → Create database**.
   Choose a location close to you, and start in **test mode** for now (we'll
   tighten this in step 6 below — test mode means it works immediately but is
   wide open, so don't skip step 6 once you're ready to go live for real).
4. Back in the project overview, click the **`</>`** (web) icon to register a web
   app. Name it anything, skip Firebase Hosting (you're using Vercel instead).
5. Firebase will show you a `firebaseConfig` object with six values
   (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`,
   `appId`). Keep this tab open — you'll paste these into Vercel in Part 3.
6. **Before real family data goes in**, go to Firestore → **Rules** tab and
   replace the contents with:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /heimdall_kv/{key} {
         allow read, write: if true;
       }
     }
   }
   ```

   Honest caveat: this still allows anyone who discovers your app's web address
   to read or edit the ledger — there's no login system in this build, the same
   trust model as the Claude artifact link you've been using. That's fine for a
   private family app whose URL isn't shared publicly. If you ever want real
   login-gated access, that's a solid v2 project — just ask.

## Part 2 — Anthropic (the AI features)

1. Go to **console.anthropic.com**, sign in, and create an **API key** under
   **API Keys**. Copy it somewhere safe — you won't be able to see it again.
2. Under **Billing**, add a payment method and, importantly, **set a monthly
   spending limit** — a few dollars is plenty of headroom for a family app (see
   the cost breakdown we discussed: typically $1–2/month).

## Part 3 — Deploy to Vercel

The easiest path is GitHub + Vercel's dashboard — no command line needed.

1. Create a free account at **github.com** if you don't have one, and a free
   account at **vercel.com** (sign up "with GitHub" — this links them
   automatically).
2. On GitHub, create a **new repository** (any name, e.g. `heimdall-ledger`),
   and upload this entire project folder into it — GitHub's web interface has
   an "upload files" option that accepts drag-and-drop, no git knowledge
   required.
3. In Vercel: **Add New → Project**, choose the GitHub repo you just created,
   and click **Import**. Vercel will detect it's a Vite project automatically.
4. Before clicking Deploy, expand **Environment Variables** and add all seven:

   | Name | Value |
   |---|---|
   | `VITE_FIREBASE_API_KEY` | from Part 1, step 5 |
   | `VITE_FIREBASE_AUTH_DOMAIN` | from Part 1, step 5 |
   | `VITE_FIREBASE_PROJECT_ID` | from Part 1, step 5 |
   | `VITE_FIREBASE_STORAGE_BUCKET` | from Part 1, step 5 |
   | `VITE_FIREBASE_MESSAGING_SENDER_ID` | from Part 1, step 5 |
   | `VITE_FIREBASE_APP_ID` | from Part 1, step 5 |
   | `ANTHROPIC_API_KEY` | from Part 2, step 1 |

   The first six are safe to be visible in the browser — they just identify
   your Firebase project. The seventh is a real secret; because it has no
   `VITE_` prefix, Vite never bundles it into the public site, and it's only
   ever read by the server-side `api/claude.js` function.

5. Click **Deploy**. In about a minute you'll get a live URL like
   `heimdall-ledger.vercel.app` — that's the whole app, working, for the
   family.

## Part 4 — Try it, then go live for real

Open the Vercel URL, click around, log a test departure, try the pantry photo
scanner and "Ask the Skald." If the AI features error, double check
`ANTHROPIC_API_KEY` is set with no typos and redeploy (Vercel → Deployments →
⋯ → Redeploy).

Once it's working: use the app's own **"Reset entire ledger…"** button (bottom
of the Roll of Stewards / Ship's Muster tab) to clear out any test data before
sharing the real link with the family.

## Part 5 — The standalone iOS app (open in Xcode)

This project also includes a real native iOS wrapper, generated with
[Capacitor](https://capacitorjs.com) — it's a genuine Xcode project (`ios/App`),
not a simulation. The app bundles the built web UI locally on the phone (so it
launches instantly, full-screen, with its own home-screen icon, even on a weak
signal) and talks to your live Firebase + Vercel backend over the network for
data and the AI features — same backend as the website, just a native shell
around it.

**You'll need a Mac with Xcode installed** (free, from the Mac App Store) — this
part can't be done on Windows or Linux; iOS builds only happen on macOS. You'll
also need a free or paid Apple Developer account to run it on your own phone
(free accounts can install on your own device for 7 days at a time; a $99/year
paid account is what's needed to keep it installed longer-term or publish it).

1. **First, finish Part 3** (deploy the web app to Vercel) — the native app
   calls that live URL for data and AI features, so it needs to exist first.
   Copy your Vercel URL, e.g. `https://heimdall-ledger.vercel.app`.

2. On your Mac, unzip this project and open a terminal in its folder, then:

   ```
   npm install
   ```

3. Create `.env.local` in the project root (copy `.env.example`) and fill in
   the same six `VITE_FIREBASE_*` values from Part 1. Add one more line:

   ```
   VITE_API_BASE_URL=https://heimdall-ledger.vercel.app
   ```

   (using your real Vercel URL from step 1 — no trailing slash). This is what
   tells the bundled native app where to send its AI requests, since it has no
   server of its own.

4. Build the web app and sync it into the native project:

   ```
   npm run build:native
   ```

5. Open the real Xcode project:

   ```
   npm run open:ios
   ```

   (or manually: open `ios/App/App.xcodeproj` in Xcode — note it's the
   `.xcodeproj`, not a `.xcworkspace`; this version of Capacitor uses Swift
   Package Manager, so there's no separate CocoaPods step. Xcode will resolve
   the Swift package dependencies automatically the first time it opens —
   this can take a minute or two on a fresh clone.)

6. In Xcode, select the **App** target → **Signing & Capabilities** tab →
   choose your **Team** (your Apple ID) under Signing. Xcode will assign a
   provisioning profile automatically.

7. Plug in an iPhone (or pick a Simulator from the device dropdown at the top),
   and press **▶ Run**. The app installs and launches with its own "Heimdall"
   icon.

**Whenever you change `src/App.jsx`** and want the native app to pick it up,
just repeat steps 4–7 (`npm run build:native`, then run again in Xcode) — the
website itself updates automatically on every push to GitHub as before, but the
native app needs this manual resync-and-rebuild since it carries its own copy
of the UI on the device.

**To actually publish it** to the App Store (rather than just running it on
your own family's phones via Xcode), that's a further step involving App Store
Connect, screenshots, and Apple's review process — a bigger undertaking than
this setup. Running it directly from Xcode onto each family member's phone (or
distributing via TestFlight, which is much lighter-weight than a full App Store
listing) is the realistic path for a private family app.


In Vercel: **Project → Settings → Domains**, add something like
`heimdall-ledger.family` (~$12–15/year from any registrar) and follow the
on-screen DNS instructions. Entirely optional — the free `.vercel.app` address
works fine.

## Updating the app later

Any time you want changes (new chore, adjusted point values, whatever), edit
`src/App.jsx` and push the change to the same GitHub repo — Vercel redeploys
automatically within a minute or two.
