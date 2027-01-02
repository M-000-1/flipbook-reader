# 3D Virtual Learning Campus — Product & Visual Blueprint

Status: planning document only. This file does not claim that the planned 3D, multiplayer, voice, or AI features are implemented.

## Product goal
Evolve Flipbook Reader Studio into an Android-first learning campus while preserving the existing local-first PDF reader. Target budget: ₹0. No paid service may be required for the core reader or first 3D prototype.

## Non-negotiable quality rules
- No fake, decorative, dead, or misleading controls.
- A control is visible only when its action is implemented and tested, or it is explicitly labelled as unavailable/planned and is not presented as usable.
- Never label a simulated local character as a real online user.
- Never label local passage search/extractive study aids as generative AI.
- Preserve user PDFs and reading metadata during upgrades. Make backups and test migrations.
- Test on Android Chrome at narrow mobile widths and on a low-memory device before release.
- Keep the existing main branch stable; develop on `virtual-campus-plan` and review before merging.

## Confirmed product decisions
- World: university campus (library + campus buildings and outdoor areas).
- Library: blend of realistic physical library atmosphere, practical digital bookshelf, and navigable 3D spaces.
- Characters: dynamic population; number adapts to device/network capacity.
- Camera: first-person and third-person modes.
- Social learning: nearby text chat, private messages, study groups, notes/book recommendations, and optional consent-based voice only if a secure supported service is available.
- Existing PDF reader: retain import, local storage, reading, bookmarks, notes, search, timer/goals, history, backup/restore, PWA/offline behavior.

## Information architecture
1. Home dashboard — Library, Campus, Reading, Study Planner, Knowledge Hub, Community, Settings.
2. Campus map — accessible 2D map and optional 3D navigation; Main Gate, Main Library, Reading Hall, Digital Lab, Classrooms, Discussion Hall, Study Help desk, Garden, Personal Study Room, Reception.
3. 3D library — lobby, shelves, quiet reading room, group tables, digital catalogue, help desk, stairs/lifts where practical.
4. Reading room — launch existing PDF reader; preserve each PDF page's own aspect ratio and dimensions; never force A4 sizing.
5. Community — nearby users, opt-in private chat, study groups, notes/book recommendations, block/report, mute, privacy controls.
6. Study planner — book-specific goals, daily timetable, reminders and progress.
7. Knowledge hub — subject areas and user-owned notes/resources.
8. Profile/settings — avatar, public display name, camera preference, accessibility, privacy and local data controls.

## Visual direction
- Photorealistic architectural language: believable scale, materials, lighting, shadows, doors, furniture, signage, circulation and accessibility.
- Realism must not obscure controls or make mobile navigation difficult.
- Coherent campus identity across buildings, signs, maps, UI panels and character nameplates.
- Nameplates show only user-chosen public display names; keep legible and avoid overlap.
- Support low/medium/high visual quality. On mobile, reduce draw distance, shadows, texture resolution, avatar count and effects before reducing usability.
- Include reduced-motion and low-bandwidth options.
- Do not load huge 3D assets on first page load; load one small first scene and lazy-load later areas.

## Character and movement
- Keyboard controls on desktop; touch joystick and camera drag on mobile.
- First-person and third-person camera toggle must work.
- Walking, turning, sitting and idle animations only when actual assets and transitions exist.
- Dynamic population is capacity-aware. NPCs are clearly distinguished from authenticated live users.
- Add collision/navigation boundaries and accessible alternatives to joystick controls.

## Social interaction and safety
- Nearby chat only for authenticated users in the same room/area, with clear presence indicators.
- Private messages follow user privacy settings; provide block, report, mute and rate limits.
- Voice is off by default and requires explicit per-session permission.
- Share notes/books by a link or explicitly selected file; explain access. Never expose local IndexedDB PDFs automatically.
- Public multiplayer requires authentication, authorization, abuse reporting and server-side validation before launch.

## Technical architecture and honest constraints
- GitHub Pages hosts static frontend but cannot alone provide accounts, shared persistent data, presence, real-time chat or authoritative multiplayer.
- Keep local-first reader usable without an account.
- Evaluate free-tier backend only after checking current quotas, privacy, region, authentication, realtime limits and terms. Do not promise unlimited free usage.
- Use a lightweight WebGL 3D stack and glTF assets; benchmark on actual Android hardware before choosing final libraries or scene complexity.
- Separate 3D module from PDF reader so a 3D failure cannot break reading.
- Shared resources and messages require server-side permission checks. Never put privileged secrets in frontend code.
- Offline mode supports local books and local study tools; live presence/chat require internet.

## Delivery phases and acceptance checks

### Phase 0 — Baseline and safety
Record current main commit and existing reader functions. Reproduce reported PDF errors on Android if still present. Fix only verified reader bugs on a separate branch.
Acceptance: existing PDFs open; page ratio matches source; bookmarks, notes, timer, search and backup/restore still work; no mobile regression.

### Phase 1 — Static campus design prototype
Build dashboard and one library scene without fake controls. Use working navigation; omit unavailable actions or label them clearly as planned.
Acceptance: Android load; readable at 360px; no horizontal overflow; performance measured on target device.

### Phase 2 — Single-user 3D vertical slice
Implement one compact courtyard and one library interior, movement, collision, camera toggle and accessible fallback navigation.
Acceptance: all controls work; no stuck character; performance target measured on actual device; PDF reader remains usable.

### Phase 3 — Library interactions
Add interactive shelf/catalogue and open selected local PDF in existing reader.
Acceptance: correct PDF opens; page dimensions preserved; no dummy books presented as user files.

### Phase 4 — Accounts and multiplayer foundation
Choose backend; implement authentication, profiles, authorization, presence and NPC/live-user distinction.
Acceptance: two separate test accounts join same room; presence updates; unauthorized access is rejected.

### Phase 5 — Community and study together
Add nearby chat, private chat, study groups and explicit note/link sharing; voice only after moderation and permission design.
Acceptance: two-account end-to-end tests; block/report/mute work; shared files are permission-checked; reconnect/offline states are honest.

### Phase 6 — Release readiness
Run Android device, performance, accessibility, security, backup/restore and service-quota tests. Publish only features that pass.

## Definition of done
A feature is done only when its UI action is connected to real behavior, loading/error/empty states are handled, permissions are checked, Android testing is recorded, and limitations are documented accurately.
