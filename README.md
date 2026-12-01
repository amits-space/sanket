# Sanket

Sanket is a self-personalizing, browser-based head pointer delivered as a Progressive Web App (PWA).

## Local Development

```bash
npm install
npm run dev
npm test
npm run build
```

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Keep the default Vite settings:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Deploy and open the generated `https://...vercel.app` link on your laptop and phone.

> **Note:** Camera access (`getUserMedia`) fails on plain `http://` and on any link that is not HTTPS (except `localhost` during local development). Always test phones using the Vercel HTTPS link.
