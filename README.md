# Kale Steffy Christina — The Frequency of Stories

An experimental editorial publication, filmmaker's visual notebook, analogue radio archive, and contemporary storytelling portfolio for **Kale Steffy Christina** (*The Frequency of Stories — An Archive of Almost Everything*).

## Structure
- `index.html` — All 8 editorial chapters + immersive Project Dossier modal
- `styles.css` — Custom editorial palette (`#F5F0E7`, `#242321`, `#C16E4B`, `#B68B87`, `#85836C`), Times New Roman serif & monospace typography, contact sheets, 35mm film strips, vinyl deck, radio tuner, and broadsheet grids
- `data.js` — Single source of truth for all 12 archival projects, 4C Radio broadcasts, and JoyRise NGO case study plates
- `script.js` — Live waveform canvas, archive category filtering & drag-to-scroll rail, vinyl turntable & multi-track timeline, aspect-ratio frame filter, FM radio tuning dial, inline Spotify embeds, and `#project/<id>` dossier navigation

## Viewing Locally
Double-click `index.html` to view immediately, or run a local server so YouTube embeds stream inline (YouTube blocks iframe embeds on `file://` URLs):

```powershell
cd c:\Users\steff\Downloads\the-frequency-of-stories
npx serve .
```

## Hosting
Upload the `the-frequency-of-stories` folder to **Netlify Drop**, **Vercel**, or **GitHub Pages** for a live portfolio URL.
