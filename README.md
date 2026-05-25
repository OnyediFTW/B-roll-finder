# B-Roll Finder

A local web app for video creators. Paste a script, let Claude break it into b-roll segments, and fetch matching video footage from Pexels.

## File structure

```txt
/broll-finder
  index.html
  server.js
  .env
  package.json
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Add your API keys to `.env`:

```bash
ANTHROPIC_API_KEY=your_key_here
PEXELS_API_KEY=your_key_here
```

3. Start the local server:

```bash
node server.js
```

Or:

```bash
npm start
```

4. Open:

```txt
http://localhost:3000
```

## Notes

- API keys stay on the backend.
- The frontend never sees your Anthropic or Pexels keys.
- `/analyze` calls Claude.
- `/search` calls the Pexels Videos API.
