# Art and asset credits

- **Lunar surface:** [Solar System Scope](https://www.solarsystemscope.com/textures/),
  [2K Moon color map](https://www.solarsystemscope.com/textures/download/2k_moon.jpg),
  used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  Adapted into a spherical, warm-toned illustration of the historical Moon.
- **Birthday Moon geometry:** [NASA/JPL Horizons observer table for December 11, 2003](https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=%27301%27&OBJ_DATA=%27NO%27&EPHEM_TYPE=%27OBSERVER%27&CENTER=%27500%40399%27&START_TIME=%272003-12-11%2012%3A00%27&STOP_TIME=%272003-12-11%2012%3A01%27&STEP_SIZE=%271d%27&QUANTITIES=%2710%2C14%2C16%2C17%27),
  DE441, geocentric, **12:00 UTC**: 93.65950% illuminated. The render uses
  the apparent sub-observer longitude/latitude, lunar pole position angle
  and sub-solar position angle. Celestial north is up; the tilt relative to
  a particular observer’s horizon depends on place and time. The
  [US Naval Observatory phase table](https://aa.usno.navy.mil/api/moon/phases/date?date=2003-12-01&nump=5)
  puts full Moon on December 8 at 20:37 UTC and last quarter on December 16
  at 17:42 UTC: December 11 was waning gibbous.
- **Typefaces:** Cormorant Garamond (Christian Thalmann) and Inter (Rasmus
  Andersson), distributed under the SIL Open Font License. Latin variable
  font subsets are bundled locally so the keepsake works without Google Fonts
  requests. License files are in `public/fonts/`.
- **Icons:** [Lucide](https://lucide.dev), ISC license.
- **Starter photographs:** [Unsplash](https://unsplash.com/license).
  The asset IDs and exact download URLs are in
  `scripts/fetch-starter-assets.mjs`. These are sample landscapes and still
  lifes rather than personal photographs of the recipient.
- **Original artwork for this project:** procedurally rendered night
  landscapes and lake reflections, botanical bouquet, wrapping and gift tag,
  stars, gesture engravings, cake, lanterns, moon-and-tulip application icon,
  and decorative orbital charts.
- **Music:** four locally synthesized and arranged instrumental recordings.
  The birthday waltz incorporates the traditional public-domain birthday
  melody; the other three use original short themes.

## Optional regeneration

The finished assets are checked in. Python is not needed to run or build the app.
To regenerate the historical Moon, run `node scripts/render-birthday-moon.mjs /path/to/2k_moon.jpg`
after `npm install`. To regenerate the nightscapes, install Pillow and NumPy in a Python environment and
run `python scripts/make-scenery.py /path/to/2k_moon.jpg`. For music, install
NumPy and ffmpeg, then run `python scripts/make-music.py`. Restore the sample
photos / fonts with `node scripts/fetch-starter-assets.mjs` after `npm install`.
