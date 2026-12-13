# Midnight Velvet & Starlight

A private December 11 birthday keepsake. The scenes fill the browser on
desktop and open edge-to-edge on phones. **Controls → Phone preview** brings
back the decorated 430 × 932 desktop frame. No accounts, analytics, camera,
microphone, or backend are required.

## Open it

From this **`bday`** folder, using Node 22.12+:

```sh
npm install
npm run dev
```

Open the local address Vite prints. A phone on the same Wi-Fi can use the
network address. The welcome note recommends headphones and the soundtrack
tries to start on load. If the browser blocks autoplay, touch one star or
use an entrance button to start it. The evening can unfold all the way to
the birthday card without another tap.

## Make it yours

**`src/data/keepsakeContent.js` is the single editorial source.** It contains
all interface labels, welcome lines, chapter names, flower meanings, photo
captions and notes, letter paragraphs, gestures, compliments, wishes, and the
playlist. Starter language and scenic photographs are ready to replace.

- **Flowers:** `garden.pickingOrder` sets the order of the six illustrated
  stems. In `garden.flowers`, edit each stem’s `meaning` and `note`: the first
  is what the flower stands for, the second is why you picked it for her.
  The same personal note can be read again from the finished bouquet.
- **Photographs:** put images in `public/photos/`. Edit `memories.photos`,
  providing `src`, `alt`, `caption`, `note`, and an optional `track` ID.
  The print fills its frame; an optional `position`, e.g. `"50% 30%"`,
  chooses the crop's focal point. **Full photo** always shows the whole image.
  The gallery adapts to the array length. Add eight, twenty, or more.
- **Music:** put your MP3s in `public/audio/`. Each `audio.tracks` entry has
  `id`, `category`, `title`, `artist`, and `src`. Keep IDs unique and update
  `initialTrack`, `letterTrack`, and `finaleTrack` to match. Set the two
  category labels in `audio.categories`. The four included recordings are
  locally generated instrumentals. `audio.artwork` supplies the default Now
  Playing cover. A track can override `artwork` with a local image path or a
  Media Session artwork array (`src`, `sizes`, `type`).
- **Letter:** edit `letter.salutation`, `letter.paragraphs`, and `letter.closing`.
  Use one entry per paragraph, or paste a longer entry with blank lines. The
  typewriter and the full reader use the same paragraphs.
- **The sky:** edit `finale.compliments` (7–10 lines) and `finale.wishes`.
- **Signs:** keep each meaning among its three `choices`. The four sign IDs
  match their bespoke SVG illustrations. Discoveries, lit stars, mute, and
  the touch-feedback preference are saved on the recipient’s device.

Paths omit `public`: use `/photos/photo-1.webp`, not `/public/photos/photo-1.webp`.
Use audio and photos you have permission to share. Local paths keep the
complete edition available offline.

### Prepare a set of photographs

```sh
npm run photos -- "/path/to/your photos"
```

Sharp sorts the input naturally, applies EXIF orientation, removes metadata,
and writes retina-sized WebPs to `public/photos/photo-1.webp`, etc. This
replaces the numbered starter photos; the source directory is untouched.
An optional second argument selects another output folder.
Keep `memories.photos` in that same order. If your set has more or fewer than
eight photos, add or remove entries so only the intended photos appear.

## One continuous night

Every launch opens with the invitation beneath the birthday moon and an
interactive three-star swipe constellation. Discovered signs and preferences
stay saved. Touching or swiping the three stars lights the constellation on the
opening screen without entering; **Start from the stars** is the single
entrance into Act 1 (requesting camera permission when available), and
**Controls → Map → Return to the first star** replays the invitation without
erasing discoveries.

**Swipe up to reveal the next place, or down to return.** The scenery follows
your finger; when you let go it settles gently into place. A mouse wheel or
trackpad works the same way. With keyboard focus on the scene, use the arrow
or Page Up / Page Down keys. The bottom bar shows where you are, such as
**2 / 6 · Your bouquet**. The top player shows the current song; tap its
title to open the playlist, or use play/pause and mute without leaving the
scene. **Controls** below holds the named stops, Auto-glide, Touch feedback,
the map, and scene-specific tools. Tap it again (or press Escape) to fold it
away without hiding the player.

The playlist shows elapsed time and supports seeking. Previous, next, and
natural endings in manual mode move through all configured songs, across both collections.
Choosing or skipping to a song keeps it playing across scene changes; enable
**Follow the story soundtrack** to return to the chapter cues. The finale
song starts when the letter ends (or on entering the sky), repeats through
the candle and fireworks, and finishes without switching tracks at the card.
Skipping while paused selects a song without playing it. Safari uses a single reusable media
element for uninterrupted access after the first tap; browsers with the
two-deck audio graph retain crossfades. All bundled tracks and photo clips
are loudness-normalized to ~`-19.3 LUFS` (~60% level) with aligned deck gain
so volumes stay consistent across scenes and browsers.

Leave **Auto-glide** on for the one-touch experience. Switch it off to stay
in a place and explore; switch it on to continue. Holding an object, opening
a discovery, or switching tabs holds the journey clock. Touches and scrolling
grant extra reading time. The letter only folds automatically once its
closing has been reached.

The places glide vertically across a fixed viewport while the same moon,
music, and sky stay in place. One canvas paints the stars, occasional shooting
stars, camera parallax, and fireworks;
the flowers, photographs, letter, and birthday lanterns are real, accessible
objects. The scene viewport uses native vertical scroll snapping. You can
still scroll the letter, flick photos sideways, and pull the bouquet ribbon.

During the visit, the garden stop, bouquet selection, current photo and its flip, letter
position and controls, and the candle stay as you left them. The typewriter
waits while you're elsewhere. Edit `prologue`, `theatre`, and `flow` in the
content file for the invitation, gesture hints, and carried wish. Adjust
`flow.pacing` for a slower or faster experience; flower dedications and photo
notes are given reading time proportional to their actual word count.

### Things to discover along the way

- **Birthday moon:** the Moon on December 11, 2003 was **waning gibbous**.
  At **12:00 UTC**, 93.7% of its visible disc was sunlit. The invitation,
  shared sky, and birthday card use the same locally rendered, celestial
  north-up view. Noon is the date’s reference time; the artwork doesn’t
  depend on the viewer’s clock, location, or internet connection. Hold the
  Moon to gather its light. The ephemeris is in `keepsakeContent.js`;
  [art credits](CREDITS.md) include the source and regeneration command.
- **Flowers:** gather a black tulip, pink tulip, ivory lily, sunflower,
  moonflower, and forget-me-not. Each scroll or **Pick this flower** brings
  the current stem into the lower-right bunch. Scroll back to revisit a
  flower. Once all six are gathered, those stems fan out, the velvet paper
  folds around them, and a ribbon and gift tag finish the bouquet. Reduce
  Motion shows the finished poses directly. Brush a bloom to reread its note
  or untie the ribbon for the photographs. **Controls** holds the three
  arrangements, **Replay bloom**, and **Pick them again**.
- **Photographs:** tall prints on phones and wide prints on desktop make
  room for the photos. Swipe through them or tap one to turn it over. **Full
  photo** opens an uncropped, viewport-sized gallery with previous/next.
  Neither view wraps at the ends. Browsing to the last photo pauses
  Auto-glide so you can stay there or go back.
  For photo-specific music, put `photo-1.mp3`, `photo-2.mp3`, etc. in
  `public/audio/songs/`, matching the photo filenames. Restart Vite or rebuild
  after adding them. With **Follow the story soundtrack** on, changing photos
  starts the corresponding clip and Auto-glide waits for it to finish.
  Photos without a matching clip use the usual reading pace. The clips
  are also available to play individually under **Songs That Remind Me of You**.
- **Letter:** the stationery fills the scene and the words scroll inside it.
  **Read full letter** opens every paragraph immediately and pauses the
  journey while you read. **Larger text** reflows the page. The full reader
  remembers your passage during the visit and the typewriter resumes where
  it stopped. The pen controls sit under **Controls**.
- **Sky:** tap or brush the candle on the cake for the **Happy 23rd Birthday**
  greeting and edge-to-edge fireworks. When the fireworks finish, the two
  dedication lanterns rise, followed by three love-phrase lanterns (`Te amo`,
  `Je t’aime`, `Ti amo`) alternating with three “Happy birthday!” lanterns in
  different languages. They rise from randomized spots, one second apart. Tap
  a lantern to pause the sky and reveal its language and English translation
  (showing `I love you ❤️` for the love lanterns).
  Opening the map or leaving the sky pauses the show. With Reduce Motion,
  the fireworks and lanterns glow in place.
- **Birthday card:** the 23rd-birthday card is the sixth and final stop. It only
  joins the map and scroll route after the last lantern fades. **Encore**
  returns to the sky and plays the full sequence again.

Edit `birthdayAge`, `celebration.tagline`, `celebration.phrases`,
`celebration.lines`, or `finale.cardMessage` in `src/data/keepsakeContent.js`.
`hold`, `interval`, `drift`, and `stagger` set the greeting, spacing, and flight timings.

Four hidden hand illustrations have a gentle guessing/reveal flow. All four
unlock a star-kissed tulip in the garden **and finale**, plus a golden wish
lantern. The sign counter in the Star map opens a discovery journal.

## Take something home

**Save birthday card** on the final card makes a 1080 × 2340 PNG with the
historical Moon, the 23rd-birthday greeting, her selected bouquet (including an unlocked bonus tulip), and
`postcard.quote` or the letter’s closing. Download it or use the native share
sheet where supported. The image is rendered only when requested and works
offline. **Keep this on your phone** still opens the Home Screen install guide.

On the opening screen, **Start from the stars** is the single way into the
keepsake: it requests front-camera permission (video only—no microphone or
screen capture) and enters Act 1. When granted, recording runs silently in the
background with no in-page recording UI until the user reaches the final
birthday card, switches tabs, replays, hits the 15-minute / 45 MiB limit, or
leaves the page. Swiping or tapping the three stars on the opening screen
animates the constellation and moon without entering.

Camera capture requires HTTPS or localhost and `MediaRecorder`. A new
recording can be started on each visit (browser permission settings permitting);
the constraints automatically relax on `OverconstrainedError` for 30 fps Safari
and mobile cameras. Each finished or mid-way clip is saved locally in
IndexedDB (when storage is available) and queued for upload.

### Private Supabase finale upload

When Supabase is configured (`VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY`), any completed or mid-way recording with video
data uploads automatically to the private `nocturne-birthday-films` bucket
without overwriting earlier uploads. If an upload fails or occurs while offline,
the recording remains queued in IndexedDB (`pending:<name>`) and retries
automatically on the next visit or when the browser comes back online.

1. Use a dedicated Supabase project and enable **Authentication → Sign In /
    Providers → Anonymous Sign-Ins** (with CAPTCHA disabled for sign-ins). Each
    uploading browser gets its own authenticated guest identity with automatic
    token refresh. Simply visiting, starting a recording, or viewing local
    keepsakes makes no Supabase request until upload.
2. Apply all three SQL migrations in `supabase/migrations/` in filename order in
    the SQL Editor or with the Supabase CLI:
    - `202612100001_private_birthday_films.sql` (private bucket + legacy policies)
    - `202612110001_birthday_journey_film_limit.sql` (45 MiB bucket limit)
    - `202612110002_multiple_birthday_films.sql` (unique `birthday-<uuid>.(mp4|webm)` policies)
    Paste each file's contents, not its filename, into the SQL Editor. Set the
    project's global Storage file limit to at least 45 MiB. Each upload gets its
    own filename under `<auth.uid()>/`, so earlier complete or partial recordings
    are never overwritten. Postgres RLS permits the user to insert, read, and
    delete their own recordings. No public URLs or overwrite policy. Check that
    existing Storage policies don't grant broader access to this bucket.
3. For local runs, put `VITE_SUPABASE_URL` and the **publishable**
    `VITE_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_…`) in `.env` / `.env.local`
    (never put a secret/service-role key in the frontend). For Vercel deploys,
    add both variables in **Project Settings → Environment Variables** and
    redeploy, since `.env` is gitignored and Vite bakes `VITE_*` values at build
    time. The `@supabase/supabase-js` SDK is preloaded only once recording starts
    and excluded from offline precaching.
4. Test recordings in Safari or Chrome (both full runs to the birthday card and
    mid-way stops), then check **Storage → nocturne-birthday-films → `<auth.uid()>`**
    in the Supabase dashboard. Guests cannot recover their auth session on
    another device or after clearing site data.

References: [Supabase anonymous auth](https://supabase.com/docs/guides/auth/auth-anonymous)
and [private Storage policies](https://supabase.com/docs/guides/storage/security/access-control).

## On iPhone Safari

- **More screen space:** the story fits the current Safari viewport and
  expands when Safari shrinks its chrome. Swiping scenes scrolls within the
  keepsake, not the outer page, so it won't always collapse Safari’s toolbar.
  Use **Page Menu → More → Hide Toolbar** for this tab, or open the Home Screen
  app to remove the browser bars altogether. **Controls → Full-screen view**
  opens native fullscreen where supported, otherwise it shows these steps.

- **Feel a tap:** enable **Controls → Touch feedback**, then tap the **Auto-glide**
  switch itself, the **Sound** switch in the playlist, or **Read note** in Photos. On supported iPhones
  with system haptics enabled, [Safari on iOS 18 and later](https://webkit.org/blog/15865/webkit-features-in-safari-18-0/#switch)
  can give a native tick. Safari does not offer custom vibration patterns
  for a flower tap or a wish. Other browsers that expose
  `navigator.vibrate()` can request brief pulses for deliberate touches.
  Automatic story cues never request vibration. Light and chimes are
  independent of this setting; the speaker control mutes sound.
- **Use Now Playing:** start the music, then open Control Center or the Lock
  Screen. The web app supplies the track title, artist, cover art, playback
  state, and position. Play/pause, previous/next track, and supported seek
  actions control the music without moving to a different scene.
- **Dynamic Island:** iOS decides when to show an active Now Playing session
  in the island. If it appears, touch and hold to expand the system controls.
  A custom live journey-progress display would require a native app with
  [ActivityKit](https://developer.apple.com/documentation/activitykit).
  The top player is an in-page control, and the little playing indicator in
  the **desktop phone frame** is a preview. Neither draws into iOS chrome.

## Install and keep it offline

```sh
npm run build
npm run preview
```

Deploy the contents of **`dist/`** (or connect the repo to **Vercel**) on an
**HTTPS** origin. The build generates a versioned service worker that caches
static assets, music, fonts, and images, while serving HTML navigations
**network-first** (falling back to cached `index.html` when offline) so new
deploys apply immediately on reopen. Audio range requests are supported for
Safari. Open it online once and allow the first asset download to finish before
disconnecting.

On iPhone: **Safari → Share → Add to Home Screen → Open as Web App → Add**.
Then launch the installed icon. The in-app guide is also available on the
final birthday card. The service worker runs only in production builds,
keeping content edits immediate during development.

The desktop bezel scales down for shorter displays; mobile uses `100dvh` and
system safe-area insets. All chapters are freely navigable. Dialogs support
Escape and keyboard focus containment, and the experience respects reduced
motion preferences.

## Verification

```sh
npx playwright install chromium webkit
npm test
```

The suite runs in Chromium and a 430 × 932 mobile WebKit viewport. It follows
one starting touch through all six flowers, the wrapping table, every
photograph and note, the full letter, and the final card. It checks that the
same stems move during a partial drag, collect in order, retrace on reverse
scroll, and reappear in the finished arrangement. It also covers the global
route position, bouquet replay, holding each love lantern for its English
translation, the fireworks and dedication before the message lanterns, Encore, gestures and keyboard alternatives,
all four discoveries and their rewards, revisits, offline relaunch and MP3
range requests. Reading checks use an 80-paragraph sample to verify the
full reader, text sizing, bookmark and closing. Media tests drive the registered system callbacks and check
the actual audio and Media Session state across pauses and crossfades.
Test browsers silence output before the app loads without changing what the
keepsake plays for visitors.
Souvenir checks download a real PNG offline, resume a letter across reloads,
verify silent background camera capture (no recording UI) with synthetic video
input, and exercise real Supabase SDK uploads (complete runs, mid-way stops,
and offline-queued retries on reopen) against a loopback Auth/Storage server
without a hosted service or physical camera.
Physical haptic strength and Dynamic Island presentation need a real iPhone.

## Project layout

```text
src/data/keepsakeContent.js     All editable words and asset references
src/components/acts/           Interactive chapters leading up to the birthday card
src/components/journey/        Prelude, continuous score, shared moon, gestures, theatre and map
src/components/bouquet/        Layered, animated botanical SVG artwork
src/components/keepsakes/      Portrait birthday card generator and file export helpers
src/utils/birthdayFilm.js      Silent front-camera MediaRecorder, IndexedDB queue and upload orchestration
src/utils/filmCloud.js         Private Supabase Storage upload client and anonymous auth
src/utils/filmLimits.js        Recording duration (15 min) and size (45 MiB) caps
src/utils/journeyBookmark.js   Saved-place persistence across reloads
src/utils/soundAndParticles.js Web Audio chimes, mute, exact-touch particles
src/utils/moonlightPlayer.js   Two-deck GainNode / single-deck Safari music playback
src/utils/systemMedia.js       System metadata, transport and seek actions
src/utils/nightSurface.js      Shared starfield camera
src/utils/haptics.js           Touch feedback support and preference
supabase/migrations/           Private bucket and RLS SQL migrations
public/art/                    Locally rendered landscapes and lunar images
public/photos/                 Starter photographs / your photographs
public/audio/                  Loudness-normalized MP3s and photo clips
scripts/optimize-assets.mjs    Mobile image preparation
scripts/service-worker.template.js  Network-first navigation + offline asset precache worker
tests/                         Browser journey, playlist, reading, and souvenir checks
```

See [CREDITS.md](CREDITS.md) for sources and optional artwork regeneration.
