# Shreeyansh Asati • Video portfolio

The full-page background scrubs through the uploaded sunglasses clip in both directions as you scroll. Phones use a smaller crop. Reduced motion and data saving default to a still image. The circular button toggles the animation.

## Run on your computer

1. Extract this archive. Open the folder containing `package.json` in a terminal.
2. With Node.js 22 or newer installed, run `npm start`. No install step is needed.
3. Visit http://127.0.0.1:3000/ and http://127.0.0.1:3000/admin.
4. The first run creates a private password in `.local/admin-password.txt`. The development server stores edits in `.local/projects.json`. Keep both files private. Your local password is independent of the preview and Vercel passwords.

You can also open `public/index.html` directly to see the bundled projects and last recorded stats. Direct-file previews have no editor.

## Change the project list

Sign in through Admin in the footer. Choose Edit About for your signature, heading and biography. Choose Edit Experience to add, revise or remove timeline entries. Save and publish updates all three sections together. Save draft applies to your current browser only. Save, edit or delete an entry. Deletion affects only the portfolio. New entries appear first and the four most recent entries by list order are featured. Each needs a title, category, description, comma-separated tools and at least one HTTPS link.

To carry edits from the preview to another installation, choose **Export projects** and use the downloaded `projects.js` as `public/projects.js` before the first save there. Once a saved catalog exists, the server uses it in preference to the initial file. The editor checks for conflicting saves from other tabs. Verify your edits by refreshing the site.

## Deploy to Vercel

Vercel Hobby is suitable for personal non-commercial use within its current terms and quotas. Video plays consume bandwidth. Confirm your plan and pricing before publishing.

1. Use the extracted folder, including `api`, `public`, `package.json` and `vercel.json`. A private Git repository is optional. For a command-line deployment use `npx vercel` from that folder when ready to upload the site.
2. Select **Other** as the framework preset. Set output to `public` and leave the build command empty. Keep the root at the folder containing `vercel.json`. Do not upload only the public folder.
3. Visit `/admin`. By default edits persist in this browser only. The editor stays locked until you configure a password and redeploy. Export projects before clearing site data or enabling publishing. You can replace public/projects.js in the repo with the exported file before enabling publishing.
4. The editor requires a server-only `ADMIN_PASSWORD` (minimum 10 characters, prefer 16+ random characters). Browser storage itself can always be edited locally.
5. To publish saves to all visitors, set both `ADMIN_PASSWORD` and `PORTFOLIO_GITHUB_TOKEN` in Vercel Production and redeploy. Use a fine-grained GitHub token limited to shreeyy18-git/Shreeyansh-Portfolio with Contents read/write. Never put credentials in frontend code. Configure Vercel rate limiting for admin requests since app throttling is per instance.
6. Each published save commits public/catalog.json to main and may trigger a Vercel build. Visitors can reload after five seconds. Open pages check for changes every 30 seconds and on focus. Browser drafts are private to the device. Without a server token, sign in on the original browser and choose **Publish changes**. Provide a short-lived fine-grained GitHub token limited to this repository with Contents read/write for the single publish request. The API forwards it to GitHub without writing it to the catalog. The new catalog becomes visible when Vercel deploys the commit. If you configure a server token later, choose **Publish previous browser draft** to migrate an existing draft. Never send a token in chat.


## Content and maintenance

- `public/index.html` contains the biography, project-based timeline, contact details and links. Check the availability statement and contact address before publishing.
- `public/assets/hero.mp4` and `mobile.mp4` are the desktop and phone videos. `hero.webp` is the still fallback. The About section uses a generated portrait based on supplied imagery.
- `public/motion.js` handles playback, depth effects and 3D point rendering. `public/site.js` handles the interface and editor.
- `api/stats.js` reads the public GitHub and LeetCode profiles. The visible site requests updates every five minutes. The Vercel cache can serve stale data during refresh. Each card falls back to its own labeled snapshot if a service fails. The LeetCode endpoint may change or block requests.
- `api/projects.js` handles server-side validation, authentication, rate limits and versioned project storage. `server.mjs` provides a local development server only.
- Font and Simple Icons licensing information is in `licenses`. Project covers are original illustrations, not product screenshots.
- Run `npm test` for isolated API tests using simulated responses. No external credentials are required for these tests.
