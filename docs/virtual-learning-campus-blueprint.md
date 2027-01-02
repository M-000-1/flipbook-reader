# Virtual Learning Campus — Product Blueprint

## Product direction

Turn Flipbook Reader Studio into an Android-first, lightweight 3D Virtual Learning Campus while preserving the existing PDF reader and all local reading data. The experience combines a realistic university campus, a functional digital library, learning tools, and a moderated student community.

## Decisions already approved

- World: Library + complete University Campus.
- Characters: dynamic population, not a fixed 24.
- Camera: First Person and Third Person, switchable.
- Experience: realistic physical-library atmosphere + premium digital library + explorable 3D spaces.
- Social learning: user-to-user chat, private messages, study groups, notes/book recommendations, and Study Together.
- Constraints: Android-first, keep hosting/development costs at ₹0 where feasible, optimize for modest phones, preserve current PDF reader.

## Product map

### 1. Campus entry and dashboard
- Campus welcome/entry screen with clear 2D fallback.
- Campus map, location labels, navigation and quick access to Library, Classrooms, Digital Lab, Knowledge Centre, Discussion Hall, Garden, Reception and Personal Study Room.
- Show online state only when a real account/realtime service is connected.

### 2. 3D campus world
- One compact, polished campus zone first; expand to more buildings after performance testing.
- Realistic architecture and materials: glass, brick/stone, concrete, timber, metal, paving, vegetation, natural daylight and physically plausible shadows.
- Walkable paths, doors/entrances, stairs/ramps, seating and readable signs.
- Mobile joystick, touch camera control, interact button and optional keyboard controls.
- First Person / Third Person camera switch.
- Provide a low-graphics mode and a 2D campus map; avoid forcing 3D on low-memory devices.
- Use optimized GLB assets, compressed textures, level-of-detail, instancing, lazy loading and capped pixel ratio.

### 3. Characters and presence
- User can select/customize an avatar; show a readable display name above it with privacy controls.
- Walking, idle, sitting, reading and simple interaction animations.
- Distinguish real signed-in users from NPC/AI guide characters; never present an NPC as a real person.
- Dynamic population is capped by device/network performance, with nearby characters prioritized.
- Multiplayer presence and synchronized movement require a realtime backend; a static GitHub Pages site alone cannot provide this.

### 4. Library and reading
- Realistic 3D library hall, shelves, reception, reading desks, quiet zones and digital catalogue.
- Search/filter/category/collections and PDF upload.
- Cover thumbnails generated from the actual first PDF page.
- Selecting a book opens the existing PDF reader.
- Preserve the PDF's actual page proportions and support portrait, landscape and mixed page sizes; do not force every document to A4.
- Preserve bookmarks, notes, search, history, favorites, timer, reading goals, backup/restore and offline support.
- Keep PDFs local/private by default. Sharing a PDF or notes must require an explicit user action and clear visibility settings.

### 5. Student community
- Nearby public chat, private messages, study groups and topic-based discussion rooms.
- Share book recommendations, links and notes with explicit permission.
- Study Together: synchronized book/page session, optional shared timer, group notes and discussion.
- Voice chat is a later optional phase, disabled by default and requiring clear consent and safety controls.
- Safety controls: block, report, mute, privacy/online-status controls, rate limits, moderation tools and age-appropriate community rules.
- Do not expose personal contact details or uploaded files by default.

### 6. Learning services
- Study Planner, timetable, reminders and reading progress.
- Knowledge Hub: GK, history, science, geography, languages and other learning collections.
- Personal Space: diary, private notes, saved ideas and bookmarks.
- Study Assistant: clearly label local extractive tools versus any future connected generative AI. Never claim a cloud AI service is active unless configured.

## Technical architecture and honest constraints

### Static front end
- Keep GitHub Pages as the static website host.
- Use a mobile-first front end and a WebGL 3D engine such as Three.js.
- Keep the 2D library and PDF reader usable even if WebGL is unavailable.
- Load 3D assets and optional modules only when the user enters the campus.

### Backend required for real multiplayer
GitHub Pages does not provide user accounts, private database storage, realtime chat or synchronized multiplayer. Those require a separate backend for authentication, database, realtime presence/messages, file access rules and moderation. Evaluate a genuinely free-tier service before choosing it; free tiers have quotas and may change. Do not place service secrets in public front-end code.

### Privacy and security
- Use authentication and per-user authorization for private records.
- Validate message and upload inputs on the server.
- Use row-level access rules or equivalent authorization.
- Keep private PDFs private; signed/temporary access only if cloud sharing is enabled.
- Add report/block/mute, anti-spam limits and moderator review.
- Collect the minimum personal data needed.

## Delivery phases

### Phase 0 — Preserve and stabilize
- Create work on a separate branch; do not replace the working main branch.
- Run syntax and browser checks on the existing site.
- Verify PDF upload/open, page navigation, original page ratios, bookmarks, notes, timer, backup/restore and offline cache.
- Fix reader sizing before adding heavy 3D work.

### Phase 1 — Visual prototype
- Build a separate campus prototype route/page.
- Deliver one compact 3D campus courtyard with library exterior/interior entry, one controllable avatar, joystick, camera switch and interact prompt.
- Use placeholder geometry only as a functional prototype; replace it with optimized realistic assets after the visual direction is approved.
- Keep the original library route available.

### Phase 2 — Functional campus and library
- Add interior zones, doors, navigation, shelves and book interaction.
- Connect book selection to the existing PDF reader.
- Add device-performance settings and 2D fallback.

### Phase 3 — Accounts and social learning
- Select and configure a backend after checking current free-tier limits and security model.
- Add user accounts, presence, text chat, private messages, groups, sharing permissions and moderation.
- Test two separate devices/accounts; NPCs do not count as multiplayer testing.

### Phase 4 — Study Together and polish
- Add synchronized reading sessions, group notes and optional consent-based voice.
- Optimize Android performance, accessibility, loading and offline behavior.
- Test on lower-memory devices and slow networks.

## Acceptance checklist

- Existing PDF books and reading metadata remain intact.
- PDF pages retain their source proportions, including landscape and mixed-size pages.
- PDF open/close and page navigation work on Android Chrome.
- Campus loads without blocking the 2D library.
- Avatar movement and both camera modes work on touch screens.
- Character names remain readable and do not overlap excessively.
- A real user can chat with another real user on a separate device only after backend setup.
- NPCs are visibly identified as guides/NPCs.
- Private books and notes are not public by default.
- Low-graphics and 2D fallback modes remain usable.
- No feature is labelled live/working until it has been tested.

## Current repository findings

- The project is a static GitHub Pages/PWA app with `index.html`, `styles.css`, `app.js`, `sw.js` and a small Android wrapper.
- The current code already includes local PDF storage, PDF.js rendering, StPageFlip, bookmarks, notes, text search, reading history, timer/goals, local study helper and backup/restore.
- The README explicitly describes cloud sync, scanned-PDF OCR and connected generative AI as unavailable.
- The current CSS applies an A4 aspect ratio to non-fallback flipbook pages. This conflicts with the requirement to preserve each PDF's original page size and should be corrected and tested before the campus work.
- Current repository inspection is source review only; no live-device/browser test has yet been performed.

## Non-goals for the first release

- Do not attempt a huge open-world city at the start.
- Do not load dozens of detailed avatars simultaneously on low-end phones.
- Do not claim real multiplayer while using local-only NPCs.
- Do not remove or rewrite the existing PDF reader as part of the first 3D prototype.
- Do not add paid services or expose secret keys in client-side files.
