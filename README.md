# Dearloom — letters worth keeping

Runs on **Cloudflare Workers** (server + website), **Turso** (database) and **Mailjet** (email). See `DEPLOY.md` for putting it online.

## Folder layout

```
dearloom/
├── worker.js           the server: accounts, letters, photos, email, delivery timer
├── wrangler.jsonc      Cloudflare settings (assets folder, 5-minute timer, keep_vars)
├── package.json        lets Cloudflare build with wrangler
├── DEPLOY.md           how to put it online and which settings to add
├── .env.example        list of the setting names (the real values go only in Cloudflare)
├── .gitignore          keeps secret files out of GitHub
└── public/             everything the browser loads
    ├── index.html      the app
    ├── letter.html     the page a recipient opens
    ├── css/            styles (theme, reader, worlds, desk…)
    ├── js/             app code, one file per part (desk, reader, worlds, sound…)
    └── email-art/      the painted pictures used in emails
```

Secrets (Turso token, Mailjet keys, Groq key, PEPPER) live only in Cloudflare → Settings → Variables and Secrets. Never commit `.env` or `.dev.vars`.

## Version history

## V4 custom soundtrack
In the studio design settings, upload a supported audio file (up to 10 MB), preview it, adjust volume, and save to your account. The audio is stored inside the letter in SQLite, and loops after the recipient opens the envelope. Browser codec support varies. Large audio may exceed browser draft storage; save to your account before closing. Total request limit is 25 MB including base64 media. Only share audio you have rights to distribute. Existing built-in melodies remain available. Email contains a link, not embedded audio. Preserve your existing .env and unfold.db when upgrading.

## V5 — Immersive reading
The soundtrack begins on opening the envelope, fades in over 1.8 seconds, loops across chapters, and has a discreet mute control. Muting does not reset the track. Returning to the sealed envelope stops playback. Custom uploads remain in the Design editor.

## V9 — Full-screen reader
Replace app.js, style.css, server.py, index.html and add letter.html. Keep .env, unfold.db and .git. New links use /letter.html?letter=ID; old links remain supported. Preview uses the same full-screen reader with a Studio return button. Browser UI errors are reported visibly. Browser smoke tests used injected local HTML/JS/CSS (no live API); verify actual delivery, custom audio and AI locally.

## V10 — The Journey
Add journey.js and journey.css; replace app.js, style.css (unchanged), server.py, index.html and letter.html. Keep .env, unfold.db and .git.
The reader is now one continuous world: the envelope arrives at night, the seal cracks and the sun rises, each chapter travels further along a lantern-lit trail through morning, golden hour and sunset, and the final letter arrives at dusk. Letters unfold from thirds, words ink themselves in, photos drop in and develop, and the paper plane carries you between chapters. Arrow keys, swipes and the trail dots all navigate; tapping a page skips its animation. Reduced-motion settings are respected. A per-page atmosphere chosen in the studio still overrides the time of day.
Seal & send has a new "Your name" field and a live preview of the exact email the recipient receives: an airmail envelope with postmark, stamp and wax seal, a personalised subject ("Hamza sealed a letter for you ✉"), inbox preview text, and Reply-To set to your account email. Fonts load from Google Fonts with system fallbacks.

## V11 — Questions, stickers and soundtrack
Add stickers.js, sound.js and ask.js; replace journey.js, journey.css, app.js, index.html, letter.html and server.py. Keep .env and unfold.db.
- New home page inside the night-sky world. "Write a letter" starts a guided set of 14 questions, one per screen (who it is for, how it began, inside jokes, a secret, the final words, stickers and a soundtrack). The sky moves from dawn to dusk as you answer, answers autosave, and anything can be skipped. At the end it builds the full journey, which you can preview, edit in the studio or send. Signed-in users can optionally let AI polish the wording.
- Stickers: 35 original illustrated die-cut stickers in six groups (Love, Nature, Sky, Keepsakes, Words, Tape) plus the old emoji. Add them in the studio's Decorate panel; stickers chosen in the questions are placed on every page automatically.
- Music: the studio's music button now opens a soundtrack window with a preview button for every song. Five new generated songs (Daydream, Moonlight, Warm memories, Golden hour, Lullaby) use soft pads, a music-box melody and reverb. Upload your own song from the same window.

## V12 (stage 1 of 4) — Candlelit library redesign
Add theme.js and theme.css; replace index.html, letter.html, ask.js and server.py. Keep .env and unfold.db.
- New look: dark leather, candle gold and forest green, with old-style serif and calligraphy fonts (EB Garamond, Cormorant Garamond, Pinyon Script from Google Fonts).
- Dark by default; the sun/moon button in the header switches to a light parchment theme, remembered per browser.
- New home page with an illustrated candlelit still life (the flame flickers), "How it's made" index cards, a preview of what the recipient gets, and "Begin a letter" everywhere.
- Every existing page (studio, sign in, My letters, Seal & send, soundtrack window) is restyled to match. Questions, studio layout and the reader get rebuilt in stages 2 to 4.

## V12 (stage 2 of 4) — Writing desk and Seal & send
Add seal.js; replace ask.js, theme.css, index.html, letter.html and server.py. Keep .env and unfold.db.
- The questions now happen at a candlelit writing desk: six parchment pages (who it's for, the occasion and feeling, how it began, what you love about them, the final words, your signature and song), turned like book pages, with a page ribbon showing progress. Save & exit anytime; it picks up where you left off.
- After the six pages, an "Add more chapters" page lets you add as many optional chapters as you like (an inside joke, a moment you'll never forget, a hidden note, a hope for the future, a thank you, or your own titled chapter), with a live table of contents.
- Finishing touches (stickers, optional AI polish), then the letter is "bound" and you get a contents page with Read it / Edit / Seal & send.
- Seal & send is now three clear choices (right now, on a special date with yearly/monthly/weekly repeat, or just a private link), sign-in or sign-up right on the page, a live inbox preview, and a wax-seal confirmation screen with a copy-link button.
- On phones, Back/Continue sit in a bar pinned to the bottom of the screen.

## V12 (stage 3 of 4) — The studio
Add studio.js; replace journey.js, journey.css, theme.css, index.html, letter.html and server.py. Keep .env and unfold.db.
- You now edit directly on the page: click the title or words on the parchment and type. Photos have their own "Add a photo" spots with Replace/Remove.
- Each chapter picks a layout: Text, Photo (big photo then words), Quote (one line, beautifully), Collage (up to four photos) or Freeform (the drag-anywhere canvas, with paper colours, stickers and object controls). The envelope and final letter can be Classic or Freeform. Switching away from Freeform keeps your freeform design safe, so switching back restores it.
- Contents list on the left with drag to reorder (or Move up/down), Duplicate and Delete (undoable). "Add a chapter" adds a page and puts you straight into its title.
- "This page" tab: layout, hidden note, chapter actions. "Letter" tab: who it's for, signature, handwriting style (book serif, handwritten, clean), ink colour, soundtrack, the letter's sticker set and the AI writing partner.
- Undo/redo buttons and Ctrl+Z / Ctrl+Shift+Z. A small status shows when your work is saved.
- On phones the pages become a swipeable strip at the top and the settings sit below the page; freeform dragging works with touch.
- The reader now shows Quote and Collage chapters properly.

## V12 (stage 4a) — Mood, multi-select, live preview, song trimming
Add mood.js; replace ask.js, sound.js, studio.js, theme.css, index.html, letter.html and server.py. Keep .env and unfold.db.
- On wide screens a live preview of the letter sits beside every question and updates as you type: title, chapters, signature, effect, atmosphere, opening and song.
- "Who they are to you", "the occasion" and "how it should feel" now accept several answers.
- New page "Set the mood": choose the effect (confetti, balloons, rose petals, fireworks, paper lanterns, golden sparkles, falling leaves, fireflies or none, each with a small live preview), blend up to three atmospheres (warm candlelight, rose dusk, bright morning, sepia film, golden hour, soft blue dawn) and how they open it (wax seal, blow out candles, untie a ribbon, light the fuse, release a lantern). Suggestions come from your occasion and feelings. All three can be changed later in the studio's Letter tab.
- Your own song: after uploading, a waveform appears. Drag the two handles to choose which part plays, press "Play this part" to hear it, and turn fade in / fade out on or off. The letter plays exactly that part on a loop.
(The reader's new effects, interactive openings and the painted occasion emails arrive in stage 4b.)

## V12 (stage 4b) — The candlelit book reader
Add book.js, book.css and the email-art folder; replace journey.js, seal.js, studio.js, theme.css, index.html, letter.html and server.py. Keep .env and unfold.db.
- Letters now open as a candlelit book. The sender's chosen opening comes first: break the wax seal, blow out birthday candles (tap, or blow into the microphone), pull the bow to untie a ribbon, light a firework's fuse, or press and hold to light a paper lantern.
- The chosen effect bursts as it opens, drifts gently behind the pages, and returns as a big finale on the final letter, signed in gold foil. Several atmospheres blend into the room's light.
- Pages turn with a style picked at random each time it's opened (page turn, slide, ink fade, fold or rise).
- The landscape journey is still available: Studio → Letter tab → Reader style.
- Emails now carry a painted scene at the top (birthday cake, rings & roses, firefly jar, bouquet, after the rain, paper lanterns, paper plane, fireworks or candlelit desk), suggested from the occasion and changeable on Seal & send. The painting is attached inside the email, so it shows even when your app isn't online.

## What's new in v13

- **Freeform pages.** Rotate with the round handle and resize from the corners. Shift-click or drag a box to select several items, then group, align, distribute, lock, hide or reorder them in the layers list.
  - Draw with a pen, add shapes, set a background image, and make pages longer (Square up to Very long).
  - Items can hang off the edge of the page, and the page grows when you drag something below it.
  - Snap guides help line things up. Shortcuts: Delete, arrow keys (Shift for bigger steps), Ctrl+D, Ctrl+G, Ctrl+Shift+G, Ctrl+A, Ctrl+C, Ctrl+V and Esc.
- **Word processor.** Headings, fonts, sizes, bold, italic, underline, strikethrough, colours, highlight, alignment, lists, indents, line spacing, drop caps and links. Works on normal pages and on freeform text (double-click to write).
- **Auto-save to your account.** When you're signed in, the letter saves to your account a moment after each change, and scheduled letters keep their delivery settings when you edit them.
- **Save points.** Name your own save points; Dearloom also keeps an automatic one every ten minutes or so while you write. You can look at or restore any of them, and restoring saves your current version first.
- **Keep a copy, no account needed.**
  - Playable letter: one .html file that opens in any browser.
  - PDF to print.
- **Signature.** Draw it and Dearloom smooths it into a nib-style ink signature. It writes itself in gold at the end of the letter.

## What's new in v14 (stage 1)

- **Going online for free:** Dearloom now runs on Render with a Turso database and Brevo email. See `DEPLOY.md` for the steps.
  - With no Turso settings it still uses the local `unfold.db` file.
  - Visit `/api/health` to check that the database and email are set up.
  - `/api/tick` sends any letters that are due. A free cron service can call it.
- **Save on every screen:** the questions, the studio, Seal & send and the finished-letter screen all have a Save button.
  - Signed in, your answers are saved to your account as you go.
  - Signing in uploads your draft only if you had worked on it.
- **Signature:** the ink now appears exactly where you draw, by mouse, finger or pen.
- **Candles:** blowing into the microphone works now (the browser's noise filter was removing the blow). The flames lean as you blow. The microphone needs https or localhost; on any other address, tap the flames instead.
- **Photos:** big phone photos (up to 25 MB) are shrunk to 1600 px as you add them, so letters stay small.

## Renamed to Dearloom

The app is now called **Dearloom** ("Dear…" letters worth keeping, like an heirloom). Every name a person sees has changed: the header, page titles, the reader, emails, downloads and guides.

Some internal names stay the same on purpose, so nothing you've saved is lost:

- the local database file `unfold.db`
- the browser storage keys

The free-hosting blueprint now creates a service called `dearloom`.

## v15 (stage 1): smooth, safe and fixed

- **Smoother reading:** the reader went from about 33 to 60 frames per second. Blur and blending effects were swapped for look-alikes that don't slow the browser, and the sparkle effects rest when nothing is moving.
- **Fail-safes:** a letter can no longer end on a blank screen.
  - Opening a link shows "Opening your letter…" straight away, and keeps retrying while the free server wakes up.
  - If the animated reader fails or draws nothing, the same letter appears as a simple, readable page with a button to try again.
  - Odd or old letter data is tidied before reading.
  - A damaged saved draft is set aside instead of stopping the app.
  - Older phone browsers get the newer features they're missing (`compat.js`).
- **Email preview:** "Break the seal" inside the preview now opens your letter in a new tab instead of breaking the preview.
- **Final page:** "Write back" is gone. "Keep this letter" downloads the letter being read, as a playable file or a PDF.

## v15 (stage 1b): moved to Cloudflare

- `worker.js` is the new server (Cloudflare Workers). It does everything `server.py` did, with the same API, so the website is unchanged.
- Scheduled letters are sent by Cloudflare's built-in timer every 5 minutes (`wrangler.jsonc`), whether or not anyone has the site open. A letter is claimed before sending, so it can never go out twice; repeating letters are rescheduled.
- Passwords use a new format with a secret `PEPPER`. Old Render accounts need re-creating (see DEPLOY.md).
- Saving the questions twice quickly no longer creates a duplicate letter.
- `server.py` stays as a backup (`DEPLOY-render.md`).
- Setup: see DEPLOY.md.

## v15 (stage 2): one letter maker, themes and reading worlds

- **One letter maker** (`js/maker.js`, `css/maker.css`) replaces both the questions and the studio. Ten steps you can jump between: For whom, Write, Theme & paper, Fonts & ink, Stickers, Envelope, Atmosphere, Music, Reading world, Finish. A live preview shows the real page as it will be read. Undo, redo, save points, Save and autosave all work as before.
- **Smart defaults:** the occasion and feeling pick a theme, effect, opening moment and world until you change them yourself.
- **Writing:** twelve question prompts, ask your own question, blank chapters, reorder, remove with undo, up to four photos per chapter, page styles (story, big photo or collage, quote), hidden notes, sign-off, signature, and optional AI help when signed in. Empty chapters are left out when you send.
- **Looks** (`js/looks.js`, `css/looks.css`): 8 themes, 17 papers, 13 borders, 9 fonts (separate title font), 10 inks plus any colour, 9 envelopes, 7 seal colours, 8 seal marks (including your initial). They apply in every reader, the downloaded copy and the email-opened letter.
- **Stickers:** about 40 new ones (vintage post, garden, seaside, night sky, doodles, words, tapes), bigger on the page and no longer clipped. Up to 8 to sprinkle, with None, A few or Lots.
- **Decorate mode** (`js/deco.js`): place stickers, emoji, photos, doodles and handwritten notes on any page. Drag, resize, turn, duplicate and bring to front, with keyboard nudging. Placement matches the reader exactly.
- **Reading worlds** (`js/worlds.js`, `css/worlds.css`): Book by candlelight, Journey through a day (the original), Seasons through a year, Night sky atlas, Seaside walk, Train window, Rainy café window, Old cinema reel.
- **Everything plays in every world:** all five opening moments (wax seal, birthday candles with the microphone, ribbon, firework, lantern), every effect, the atmosphere and the big finale burst work in all eight worlds (`js/moments.js`).
- Older letters still open as before. Half-finished answers from the old questions carry over into the maker.
- Start-up code moved to `js/start.js`, which loads last.

## v15 (stage 2b): the letter feel is back

- **No more page turning.** Every world, including "By candlelight", reads as the original v1 letter: it unfolds, the words ink in one by one with the soft blur, and the world travels between chapters. "By candlelight" is a candlelit mantelpiece with a candle lit for each chapter.
- **Animations always play.** Phones with battery saver or "remove animations" turned on used to skip every animation (old blanket rules in style.css and polish.css). A "◐ Less motion" switch in the letter itself now handles that instead.
- **Smoother on phones:** particles drawn at phone resolution, pre-drawn firefly glows, stars twinkle on alternate frames, café raindrops moved by transform. On a quarter-speed test machine: candlelight 30→52 fps, day 25→45, café 22→52.
- **No more "Local storage full":** the draft lives in IndexedDB (`js/store.js`), so letters with many photos save fine.
- **Downloads retry** each file and fetch a few at a time, so a shaky connection no longer breaks them. `/letter` (Cloudflare's address for letter.html) is recognised as the reader page.

## v15 (stage 3)

- **Maker:** steps in a side menu (a drawer on phones) with the logo, labelled Undo / Redo / Save points, and a clear save status with Retry. The page no longer jumps to the top after saving, signing or undoing. The live preview fits its box. Loading bar, button spinners and a start-up splash.
- **Big letters save to your account:** photos and songs upload once, in small pieces (`js/media.js`, `/api/media`), so autosaves only send the words. This fixes "Saved on this device · retrying…".
- **Final page:** add paragraphs, each Normal, Big, Quote, Small or P.S.
- **Photos:** replace, or edit on the page: move, resize, turn, crop and zoom, and frame (Polaroid, white border, rounded, circle, taped, none). Chapter photos can be lifted onto the page.
- **Worlds:** By candlelight, Journey through a day, Seasons, Night sky atlas, Seaside walk and the new Lo-fi Japan, each with its own transition. Train, café and cinema letters open in Day, Lo-fi Japan and Candlelight.
- **Atmosphere:** strongly recolours every world, can be set per chapter, and comes with ambient sound (rain, fire, waves, crickets, wind) made in the browser (`js/atmos.js`).
- **Email:** edit the subject, from-name, message and button text on Seal & send.
- **Delete letters** in My letters (the letter, its save points and replies; its link stops working).
- **Tracking:** Scheduled → Sent → Delivered → Opened for every letter, with errors and Try again. My letters has been rebuilt (`js/letters.js`). Delivered comes from Mailjet; Opened is recorded when the recipient opens the link.
- `server.py` (the old Render backup) has not been updated for photo pieces or tracking. Letters still save there whole, but use Cloudflare.

- **Maker menu:** five tabs in order: For whom → Write → Look (Theme & paper · Fonts & ink · Stickers) → Feel (Reading world · Atmosphere & sound · Music · Envelope & opening) → Send. Sub-tabs show above the card and in the side menu.
- **Settings kept on deploy** (`keep_vars`), and the server remembers its own address if `PUBLIC_URL` goes missing. Letters that failed to send can still be opened from their link.

## Stage 4 · The writing desk (v16)

- **Fonts:** Fraunces for titles, Literata for reading, across the site, the reader and the emails.
- **The desk** (`public/js/desk.js`, `public/css/desk.css`) replaces the old maker screens. It still uses the maker's helpers in maker.js, so keep that file.
  - Light writing desk; letters are still read in the candlelit dark.
  - Five wax-seal tabs: Who · Write · Look · Feel · Send. They sit at the bottom on phones and in a left rail on computers.
  - One question per screen, three picks chosen for you, and the rest under "More options".
  - One chapter per screen, with a contents strip to jump between chapters or add one.
  - A small live preview at the top on phones (tap it for the full letter); a large one on the right on computers.
  - Seal & send is inside the desk: review, email wording, a date or a private link, then the live delivery tracker.
  - Small details:
    - The back button steps back through the desk.
    - Enter moves to the next question; Ctrl/Cmd+S saves; Ctrl/Cmd+Z undoes.
    - Light taps (haptics) on Android.
    - The tab title names who you're writing to.
    - No input is smaller than 16px, so phones never zoom.
    - The bars clear the iPhone home bar.
- **Examples:** five finished letters, one per world. Read them on the home page, or start from one ("Make it yours").

## v16.4 · Smooth, soft and readable

- **Performance** (`js/perf.js`, `css/perf.css`), found by profiling on a slowed phone:
  - The world's colours were animated variables on the reader's root, restyling every element on every frame for 2.6 s after each turn. The scenery now crossfades instead.
  - The sun and moon move by transform.
  - No animated blur on phones; clouds and shadows are drawn as gradients.
  - The desk saves after a short pause instead of on every key.
  - Page turns went from 18–27 fps to about 45 fps on a 4×-slowed phone.
- **Sounds** (`js/paper.js`): softer, warmer, fewer. In letters: seal, unfold and page turn, each timed to its animation. At the desk: a wax press and a bell when a letter is sent.
- **Desk colours:** Cream, Candlelit, Midnight and Rose, picked in the left rail or the ⋯ menu.
- **Fixes:**
  - Six papers (Midnight chart worst) were tiled into a dotted mesh; now fixed.
  - The signature pad shows the letter's own paper.
  - Readable small text on every desk colour, the header button in light mode, and Delete.
  - The preview envelope no longer clips names.

## v18.1 · Forgot password
- "Forgot password?" on both sign-in forms (the account page and the desk's Send step).
- It emails a one-time link (via Mailjet) that works for 30 minutes. Choosing a new password signs you in and signs out every other device.
- Safe by design: the same answer whether or not an email has an account; only a hash of the link's code is stored; at most 3 links an hour, one a minute; the code is removed from the address bar as soon as the page opens.
- Accounts from the old server can use it too, instead of asking the owner to reset them.
- Needs nothing new in Cloudflare: it uses the same Mailjet settings and `PUBLIC_URL` (or the site address it remembers). A new `resets` table is created automatically.

## v18 · The nostalgic touch, a writer's toolbar and a quiet helper
- **Fonts are now part of the site** (`public/fonts`, 22 files). Before, they came from Google Fonts, and on networks that block it the site fell back to Comic-Sans-like system fonts. Now every visitor sees Fraunces, Literata and the letter fonts, including Nastaliq for Urdu.
- **The desk is a wooden desk** with Day and Night moods; you write on a sheet of paper with a postmark, washi tape and typewriter labels.
- **Home page:** a sealed envelope. Scroll (or tap the seal) and the wax cracks, the flap opens and the letter slides out. With less motion it simply shows open.
- **Real wax** everywhere (envelope, letter, desk tabs, sent stamp): hand-pressed, slightly uneven, with drips, and it cracks in two when broken.
- **Hands-on openings:** drag the ribbon until it unties; press and hold the seal until it cracks. A quick tap still works.
- **Toolbar like a word processor** (bold, italic, underline, colours, fonts, sizes, lists, alignment, dividers, drop cap, links) plus a small bubble when you select words, so single words can have their own font.
- **Instant preview:** the letter on the right updates as you type and follows the page you're on.
- **The quiet helper (Groq):** ✧ Help in each writing box gives ideas when you're stuck, or polishes your own words (fix, warmer, shorter, more poetic) in English, Urdu or Roman Urdu. You always choose to use it or keep yours, and can put yours back. After choosing an occasion, Dearloom shows why it picked the look, world, song and opening, and can suggest chapter questions. It never writes the letter for you. Needs `GROQ_API_KEY` in Cloudflare (Variables and Secrets) and a signed-in writer.
- **Urdu:** each paragraph sets its own direction, so Urdu reads right to left in Nastaliq next to English and Roman Urdu.
- **The reader chooses how words appear:** Words: Ink (written in one by one), Fade, or Instant. Remembered on their device.

## v17 · Paper is square, wax is round, and lighter to load

- **Design system** (`src/css/design.css`):
  - **Corners:** paper (cards, inputs, panels, letters, messages) has crisp 4px corners. Every control (buttons, chips, tabs) has 8px corners. Wax (seal tabs, ticks, icon buttons, the send seal) is round.
  - **Spacing:** one fluid scale that grows from a 320px phone to a 1920px screen, checked automatically at 8 widths for overflow, clipping, overlaps, edge-crowding and tap sizes.
  - **Icons and type:** the reader's icons are one drawn line set (`src/js/design.js`), and the top bar is aligned, with serif type throughout.
- **Automatic quality:** if a phone struggles while reading, the floating particles thin out; nothing else changes.
- **Lighter loading:**
  - The letter page loads only the reader: 35% less for every recipient.
  - Every file is minified and fingerprinted, so browsers cache it for a year and refetch only what changed.
  - Fonts connect earlier.
- **Folder layout:** edit **`src/js`** and **`src/css`**, then run **`npm run build`**. That writes the small files into `public/` and updates the fingerprints in both HTML pages. Commit `public/` as usual; Cloudflare needs no new settings.

## v17.1 · Fewer files (112 → 44)

Files that always load together are now joined, in their original order:
- **Scripts (`src/js`):**
  - `core.js`: compat, app, store, stickers
  - `reader.js`: sound, journey, rich, mood, ask, seal
  - `letter.js`: book, safe, theme, sign, keep, media, looks, worlds, moments, atmos
  - `account.js`: letters
  - `finish.js`: paper, perf, design, start
  - Desk only: `desk-stickers.js`, `desk-write.js` (free, studio), `desk-maker.js` (maker, deco), `desk.js`

  Each joined file marks where every original file begins.
- **Styles (`src/css`):** `base`, `looks`, `desk`, `finish`, built into a single `public/css/site.css`.
- **The letter page** loads only the 5 reader groups; the site loads all 9.

Checked after joining: all 44 reference screens are pixel-identical, and every sound, sticker, desk, letter-page, download, access-code and quality test passes.
