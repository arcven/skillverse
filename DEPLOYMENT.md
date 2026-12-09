# Deploy SkillVerse

## GitHub Pages

The [public SkillVerse website](https://arcven.github.io/skillverse/) is published by the **Deploy SkillVerse to GitHub Pages** workflow. In **Settings → Pages**, set **Source** to **GitHub Actions**. Push a tested commit to `main` or select **Run workflow** under **Actions**. The workflow uses the configured Pages URL for the sitemap and canonical metadata.

To roll back a faulty deployment, revert its commit on `main`. GitHub Pages uses the build’s HTML content security and referrer policies. Custom HTTP header rules in `public/_headers` apply on Cloudflare Pages.

## Cloudflare Pages

Use an authorized Cloudflare account. If the project creator is under 18, have a parent or guardian manage hosting. Cloudflare’s privacy policy says its services are intended for adults. [Cloudflare privacy policy](https://www.cloudflare.com/privacypolicy/)

## GitHub integration

1. Sign in to the [Cloudflare dashboard](https://dash.cloudflare.com/). Open **Workers & Pages**, select **Create application**, open **Pages** and choose **Connect to Git**.
2. Authorize the Cloudflare GitHub app for the SkillVerse repository and select it. Choose access to that repository alone if the installer offers a repository selection.
3. Enter the settings below and select **Save and Deploy**. Use the HTTPS URL shown for the successful production deployment.

| Setting | Value |
| --- | --- |
| Project name | skillverse, or an available variation |
| Production branch | main |
| Framework preset | None. This repository uses a native static build. |
| Build command | `npm run build` |
| Build output directory | dist |
| Root directory | Project root |
| Plan | Free |
| Environment variables | Leave empty for the default Pages address. For a custom canonical origin, set `SKILLVERSE_URL` to its full HTTPS base URL. |

The build derives its stable canonical address from Cloudflare’s deployment URL. Commits pushed to main deploy to production. Use a separate branch and its preview deployment to test major changes. [Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)

## Direct Upload

Use this option when GitHub integration is unavailable. Switching a Direct Upload project to Git integration requires creating a new Pages project. [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)

1. In **Workers & Pages**, choose **Create application**, open **Pages**, and select the drag-and-drop upload option.
2. Name the project skillverse. Upload `SkillVerse-Cloudflare-Pages.zip` and choose **Deploy site**. The archive includes `index.html`, `404.html`, `_headers` and `_redirects` at its root.
3. Compare the final project URL with the canonical address in the supplied ZIP, `https://skillverse.pages.dev/`. If Cloudflare assigns a different address, run the following PowerShell commands from the source folder with the actual URL. Upload the new `dist` folder or ZIP its contents with `index.html` at the archive root.

```powershell
$env:SKILLVERSE_URL = 'https://your-actual-project.pages.dev/'
npm.cmd ci
npm.cmd run build
```

## Verify the public release

- Open the production HTTPS URL in a fresh browser profile. Check desktop and phone layouts, images, system fonts and the console. Verify the HTML response has Content Security Policy, Referrer Policy, Permissions Policy and Content-Type protection.
- Open `/mission/first-startup` and refresh the resulting hash route. Visit `/learn/business-simulator/` and `/preview/first-startup/` directly. Check that an unknown path returns the branded 404.
- Verify the manifest and icons load and the service worker activates. Launch the installed app where available. Go offline and reload, then complete a mission and confirm XP and achievements persist.
- Run the automated mission and browser checks locally. Smoke-test the hosted mission types, SkillOS apps and JSON backup and restore. Run Lighthouse on the production origin with a mobile profile to inspect performance and accessibility.
- Check `/robots.txt` and `/sitemap.xml`. The actual production HTTPS origin should appear in the sitemap, canonical links and social metadata.

## Search Console and Bing

Add the published URL as a URL-prefix property in Google Search Console. Add the ownership meta tag supplied by Google to the source `index.html` head, redeploy and verify. Submit `sitemap.xml` in **Sitemaps**. [Google site verification](https://support.google.com/webmasters/answer/9008080) · [Sitemaps report](https://support.google.com/webmasters/answer/7451001)

In Bing Webmaster Tools, import the verified Google property or verify the same site with Bing’s meta tag. Submit the published sitemap under **Sitemaps**. [Bing site verification](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b) · [Bing sitemaps](https://www.bing.com/webmasters/help/sitemaps-3b5cf6ed)

## Updates, rollback and backups

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run test:browser` before pushing updates to main. For Direct Upload, rebuild and upload the static files as a new production deployment.

To restore an earlier build, select it in **Workers & Pages → project → Deployments** and choose **Rollback to this deployment**. Revert the faulty commit separately so the next push does not redeploy it. [Cloudflare rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)

To move player progress, select **Settings → Progress data → Export JSON** on the original device or website origin. Import the file on the destination and confirm the replacement. Keep a copy of the backup and of each known-good release ZIP.

## Cost

Estimated additional infrastructure cost is **₹0/month within the free-tier limits**. The app uses GitHub Free, a Cloudflare Pages Free subdomain and browser storage. It requires no runtime servers or API keys. [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/)
