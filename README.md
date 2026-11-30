# VaaniQC
Voice-first QC prototype for Indian factory floors. React + Vite + Tailwind, no backend and no API keys.

## Run
- `npm install && npm run dev` then open http://localhost:3000
- Or `docker compose up` then open http://localhost:3000

## Demo walkthrough
- Switch Worker / Supervisor in the top bar.
- Worker mode: choose Hindi, Tamil, Telugu or Indian English; use Start check or the Simulate speech field.
- Demo mode stages a valid value, an out-of-spec reading and an offline queued reading; click Next demo step.
- Toggle the network icon to simulate offline mode.
- Supervisor mode shows 40 seeded readings across three workers, KPIs, a length chart, alert state, configuration and CSV export.

## Prototype boundaries
Browser SpeechRecognition availability and language quality vary by browser/device; the simulator works without a microphone. IndexedDB stores readings locally. Offline reconnect/sync is simulated and there is no remote server. Configuration currently edits the part name and frequency; parameter limits are seeded. This is a demo, not a validated industrial measurement or safety system.
