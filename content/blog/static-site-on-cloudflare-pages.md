---
title: Putting a static site on Cloudflare Pages
date: 2026-12-06
summary: What Cloudflare Pages needs from a repo, and the special files and folder that make it more than a file host.
---
Cloudflare Pages takes a Git repository, builds it if it needs building, and serves the result from Cloudflare's network. For a plain static site there is almost nothing to configure. You connect the repo, pick a branch, and every push to that branch becomes a new deployment. Other branches get their own preview addresses, which is handy for checking a change before it goes live.

## The two settings that matter

Pages asks for a build command and an output directory. If your site is just HTML, CSS and JavaScript files that are ready to serve, you can leave the build command empty and point the output directory at the folder that holds them. If you use a build script that generates pages, the build command runs it and the output directory is whatever folder the script writes into, for example `dist`. Most failed first deployments come down to one of these two being wrong, so check them first when a deploy shows a blank page.

## Special files and the functions folder

Two plain text files in the output directory change how Pages behaves. A file named `_headers` lets you set response headers for specific paths, which is the right place for a Content-Security-Policy, cache rules and headers like `X-Content-Type-Options`. A file named `_redirects` handles redirects and rewrites, so an old URL can point to a new one without any code.

The more interesting piece is the `functions` folder. Files inside it become server-side routes, and the file name decides the URL. A file at `functions/api/hello.js` answers requests to `/api/hello`, and a name like `[[path]].js` catches everything under a folder. This is how a mostly static site can still have a small API, for example a contact form handler or a login endpoint, without running a separate server.

## Testing before you push

A plain static server such as `npx serve .` is fine as long as the site is only static files. It does not run your functions though, so a site with a `functions` folder should be tested with `npx wrangler pages dev .` instead. That runs the same runtime Cloudflare uses and reads local secrets from a `.dev.vars` file.

## Keeping secrets out of the repo

Tokens, passwords and signing keys belong in the project's environment variables in the Cloudflare dashboard, not in the code. Locally, keep them in `.dev.vars` and add that file to `.gitignore` so it can never be committed by accident. If a secret does end up in a public repo, treat it as leaked and replace it, because deleting the commit later does not undo the exposure.
