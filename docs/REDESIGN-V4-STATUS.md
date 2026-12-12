# Lino Story redesign v4 — branch status

Branch: `lino-redesign-v4` (from main `2deb504`). Not merged; awaiting owner's explicit approval.

## Done
1. Complete redesign layer `assets/lino-v4.css`: mobile-first, big touch targets, pink/purple/sky palette, Lino identity preserved.
2. Together reader: "اقرأ واسمع وشوف الصورة مع بعض" on every card and in the reader — picture top, text below, recorded voice playing, sentence highlighting + auto page turn (existing v2 timing).
3. Mario-style adventure map `#adventure-map`: winding dashed path, 18 numbered nodes in 6 worlds, locked/unlocked/done states, story missions, stars saved on device (`lino4_map`, plus existing games progress).
4. English version: language toggle flips UI direction (RTL/LTR), translates main interface strings, all 18 story titles and English synopses, with English text-to-speech for title + synopsis. Full story body text and recorded narration remain Arabic — stated in the UI.
5. Admin `#admin`: honest static-site limits. Local-only admin on this device (announcement banner, hide/show stories in display, export/reset settings). No password in code, no API keys, no cloud sync claim. Full admin remains in the original Muse store.

## Preserved
18 stories / 100 pages, audio, images, `#story-N` links, 24 coloring plates and studio, Snow White cover + pages 1/2/4, no geometric coloring pack loaded, no ads/tracking/child data.

## Not done / limits
- No cloud admin, upload, or automatic sync on static GitHub Pages (needs a server/database phase).
- Story body text and recorded narration are not translated to English; only UI, titles, synopses, and English TTS summary.
- Snow White pages 3/5/6 still missing (image generator refusals earlier).
- No mobile screenshots from this environment (no local browser); jsdom logic tests passed. Real-phone visual/touch test needed before merge.
- No new binary files; nothing needs browser upload.
