# 🌙 Late Night Video

**A late-night rental counter you can swipe through.** Keep the films you want, tear off the receipt, send the link to someone.

A small, single-page demo: 71 films on the shelf, no accounts, no server, no build step.

---

## ⚡ Quick Start

Open `index.html`, or visit the live page. That is the whole install.

- **Drag** a case left or right, or use the **Pass** / **Keep** buttons.
- **Arrow keys** work too: `←` pass, `→` keep. `Z` undoes. `R` opens the receipt.
- Keep a few films, then press **Print receipt**.
- Press **Tear off & send** to get a link. Whoever opens it sees only your picks, chooses one, and sends an answer link back.

## 🧭 What It Does

- **The deck.** 71 film cases, dragged with a bit of weight: they rotate around the point you grabbed, snap back if you let go early, and spin off when you commit.
- **The sleeve.** Every film you keep slides into the paper sleeve on the right, which thickens as you go.
- **The receipt.** A thermal-paper strip that prints your shortlist in mono type, with the total runtime, a barcode and a torn edge. This is the part worth remembering, and the part you send.
- **The link.** The shortlist travels in the URL fragment (`#p=…`), so a friend opens the same page with only your films in the deck. Their pick comes back as another link (`#a=…`). No backend, nothing stored on a server.
- **It remembers.** Your deck position and your shortlist are kept in `localStorage`, so a reload does not lose the session.

## 🛠️ Built With

- Plain HTML, CSS and JavaScript. No framework, no bundler, no dependencies.
- Pointer Events for the drag, `requestAnimationFrame`-free springs via CSS transitions.
- Google Fonts: Big Shoulders Display and IBM Plex Mono.
- Hosted on GitHub Pages.

## 📝 Notes

- **Posters and film facts are not mine.** Poster images, runtimes, directors and the one-line blurbs come from Wikipedia and Wikidata, pulled once and baked into `films.js` so the page makes no runtime API calls. The posters are non-free images used under fair use for a demo; this is not a licence to reuse them. Credit belongs to the studios and distributors.
- **The link is the whole backend.** Nothing is uploaded anywhere. If someone edits the fragment, they get a different shortlist; that is fine, it is their link.
- The layout is built phone-first at 390px and widens to a two-column counter with a live receipt on desktop.
- No analytics, no tracking, no cookies.

## 📄 License

MIT License with Attribution — Copyright (c) 2026 Muhammed Azzouz Ali

**Author:** [Muhammed Azzouz Ali](https://github.com/muhammed-a-coder)
