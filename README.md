# Drift — Sleep Dashboard

A personal sleep tracker: log nightly sleep, see 7-day patterns, spot which
habits (caffeine, screens, stress, alcohol, exercise) line up with better or
worse sleep, and get browser reminders before bed.

This is a **standalone web app** — no build step, no server, no account.
Everything runs in the browser and your data stays on your device
(`localStorage`). Follow the steps below to get it onto your phone's home
screen for free, in about 10 minutes.

---

## Step 1 — Put the files online (free, via GitHub Pages)

You need these 5 files (and the `icons` folder) hosted somewhere with a
public URL. GitHub Pages is the standard free option.

1. Go to [github.com](https://github.com) and create a free account if you
   don't have one.
2. Click the **+** in the top right → **New repository**.
   - Name it anything, e.g. `drift-sleep`.
   - Set it to **Public**.
   - Click **Create repository**.
3. On the new repo page, click **uploading an existing file** (or drag files
   into the upload area).
4. Upload all of these, keeping the folder structure:
   ```
   index.html
   manifest.json
   sw.js
   icons/icon-192.png
   icons/icon-512.png
   icons/icon-maskable-512.png
   app.jsx
   ```
   (GitHub's drag-and-drop preserves folder structure if you drag the whole
   `icons` folder in at once.)
5. Scroll down and click **Commit changes**.
6. Go to **Settings** (top tab of the repo) → **Pages** (left sidebar).
7. Under "Build and deployment" → **Source**, choose **Deploy from a
   branch**. Under "Branch", choose **main** and folder **/(root)**, then
   **Save**.
8. Wait about a minute, then refresh the Pages settings screen. You'll see a
   green box with your live URL, something like:
   ```
   https://yourusername.github.io/drift-sleep/
   ```

That URL is your app, live and free, forever (GitHub Pages has no time
limit and no cost for public repos).

## Step 2 — Add it to your phone's home screen

**iPhone (Safari):**
1. Open your GitHub Pages URL in **Safari** (must be Safari, not Chrome).
2. Tap the **Share** icon (square with an arrow) at the bottom.
3. Scroll down and tap **Add to Home Screen**.
4. Tap **Add**. The Drift icon now appears on your home screen and opens
   full-screen, no browser bar.

**Android (Chrome):**
1. Open your GitHub Pages URL in **Chrome**.
2. Tap the **⋮** menu (top right).
3. Tap **Add to Home screen** (or you may see a banner suggesting this
   automatically).
4. Tap **Add**, then **Add** again to confirm.

## Step 3 — Turn on bedtime reminders

Open the app from your home screen, go to the **Tonight** tab, and tap
**Enable notifications** in the reminders card. Your phone will ask for
permission once — allow it, then toggle reminders **On**.

**Important limitation:** these are browser notifications, not a true
background push service. The app needs to stay open (it's fine if it's in
the background — just not fully closed/swiped away) for the timers to fire.
If your phone aggressively kills background tabs to save battery, the
reminder may not fire — this varies by phone and OS settings.

---

## Updating the app later

If you (or Claude) make changes to `app.jsx` or any other file, just upload
the new version to the same GitHub repo (drag it in, commit) — your live URL
updates automatically within a minute or two. Your existing sleep data on
your phone is untouched, since it's stored separately in your browser.

## Your data

All entries are stored in your phone's browser storage (`localStorage`),
under the key `drift:entries`. Nothing is sent to any server — not to
GitHub, not to Anthropic, not anywhere. If you clear your browser's site
data for this app, or switch browsers/phones, your history won't carry over
automatically.
