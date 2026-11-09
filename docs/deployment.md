# Deployment

This app is a static Vite build. It has no server, account, or remote database; learner decks and confidence scores stay in that browser's `localStorage`.

## Initial GitHub Pages deployment

1. Create a GitHub repository named `my-chinese-not-good`, add it as this checkout's remote, and push the `main` branch.
2. In the repository, open **Settings → Pages**. Under **Build and deployment**, choose **GitHub Actions** as the source.
3. Push to `main` or run **Deploy to GitHub Pages** manually from the Actions tab.
4. After the workflow succeeds, open `https://<github-username>.github.io/my-chinese-not-good/`.

The workflow installs from the lockfile, runs the full test suite, builds with `/my-chinese-not-good/` as the Vite base path, verifies every emitted asset and bundled deck, and deploys `dist/`.

To reproduce the Pages artifact locally:

```sh
npm ci
npm test
npm run build:pages
EXPECTED_BASE=/my-chinese-not-good/ npm run verify:dist
```

This follows Vite's [GitHub Pages deployment guidance](https://vite.dev/guide/static-deploy#github-pages).

## Move to a custom domain later

A custom domain serves the app at the domain root, so change the workflow's build and verification commands to:

```sh
VITE_BASE_PATH=/ npm run build
EXPECTED_BASE=/ npm run verify:dist
```

Then configure the domain in this order:

1. Verify the domain in your GitHub personal or organization Pages settings. Keep GitHub's TXT verification record in DNS.
2. In this repository's **Settings → Pages**, enter and save the custom domain before pointing DNS at GitHub Pages. This reduces domain-takeover risk.
3. At your DNS provider, add the records GitHub specifies: typically a `CNAME` to `<github-username>.github.io` for a subdomain, or GitHub's current `A`/`AAAA` records for an apex domain. Do not copy stale IP addresses from this document; use GitHub's current instructions.
4. Wait for DNS propagation and GitHub's DNS check. Propagation can take up to 24 hours.
5. Once the certificate is ready, enable **Enforce HTTPS** in the repository's Pages settings.
6. Run the workflow, open the custom domain in a private window, and verify that the browser network panel contains no failed asset or deck requests.

Use GitHub's current guides for [configuring a custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site), [verifying a custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages), and [HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https).
