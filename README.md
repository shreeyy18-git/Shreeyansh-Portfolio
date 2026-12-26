# Shreeyansh Asati • Video portfolio

This is a standalone, responsive portfolio. The full-screen film uses your uploaded sunglasses clip, with a short crossfade for a continuous silent loop. Phones get a smaller portrait crop. The pause button, system motion preferences and a poster frame cover different playback needs. There are no third-party scripts or build dependencies.

## Run on your computer

1. Extract this archive. Open the folder containing `package.json` in a terminal.
2. With Node.js 22 or newer installed, run `npm start`. No install step is needed.
3. Visit http://127.0.0.1:3000/ and http://127.0.0.1:3000/admin.
4. The first run creates a private password in `.local/admin-password.txt`. The development server stores edits in `.local/projects.json`. Keep both files private. Your local password is independent of the preview and Vercel passwords.

You can also open `public/index.html` directly to see the bundled projects and last recorded stats. Direct-file preview edits are browser-local and require local storage support.

## Change the project list

Sign in through Admin in the footer. Save, edit or delete an entry. Deletion affects only the portfolio. New entries appear first and the four most recent entries by list order are featured. Each needs a title, category, description, comma-separated tools and at least one HTTPS link.

To carry edits from the preview to another installation, choose **Export projects** and use the downloaded `projects.js` as `public/projects.js` before the first save there. Once a saved catalog exists, the server uses it in preference to the initial file. The editor checks for conflicting saves from other tabs. Verify your edits by refreshing the site.

## Deploy to Vercel

Vercel Hobby is suitable for personal non-commercial use within its current terms and quotas. Video plays consume bandwidth. Confirm your plan and pricing before publishing.

1. Use the extracted folder, including `api`, `public`, `package.json` and `vercel.json`. A private Git repository is optional. For a command-line deployment use `npx vercel` from that folder when ready to upload the site.
2. Select **Other** as the framework preset. Set output to `public` and leave the build command empty. Keep the root at the folder containing `vercel.json`. Do not upload only the public folder.
3. Add an Upstash Redis integration from the Vercel Marketplace. Choose the free tier if available. Connect the database to this project. Confirm the environment includes `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, or `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Use a write-capable REST token.
4. In Vercel, set `ADMIN_PASSWORD` to a unique random secret of at least 16 characters. Keep secrets out of frontend files. An optional `GITHUB_STATS_TOKEN` can help with public API limits.
5. Redeploy for environment changes to apply. Check access settings before going live. Run `npx vercel --prod` only if you intend to publish the site.
6. Visit `/admin` and sign in with the Vercel password. Changes persist in Redis. Authentication and writes stay disabled when credentials or storage are missing. Use separate Redis databases for unrelated deployments.

## Content and maintenance

- `public/index.html` contains the biography, project-based timeline, contact details and links. Check the availability statement and contact address before publishing.
- `public/assets/hero.mp4` and `mobile.mp4` are the desktop and phone videos. `hero.webp` is the still fallback. The About section uses a generated portrait based on supplied imagery.
- `public/motion.js` handles playback, depth effects and 3D point rendering. `public/site.js` handles the interface and editor.
- `api/stats.js` reads the public GitHub and LeetCode profiles. The visible site requests updates every five minutes. The Vercel cache can serve stale data during refresh. Each card falls back to its own labeled snapshot if a service fails. The LeetCode endpoint may change or block requests.
- `api/projects.js` handles server-side validation, authentication, rate limits and versioned project storage. `server.mjs` provides a local development server only.
- Font and Simple Icons licensing information is in `licenses`. Project covers are original illustrations, not product screenshots.
- Run `npm test` for isolated API tests using simulated responses. No external credentials are required for these tests.
