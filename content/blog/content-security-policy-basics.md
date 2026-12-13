---
title: A short Content-Security-Policy that stops most script injection
date: 2026-12-06
summary: What a handful of CSP directives do, and why keeping scripts out of your HTML makes the policy short and strong.
---
A Content-Security-Policy, or CSP, is a response header that tells the browser where a page is allowed to load content from. Its main job is to limit the damage of cross-site scripting. If an attacker finds a way to inject a script tag into your page, a good policy makes the browser refuse to run it, because it does not come from a place you approved.

## A small starting policy

You do not need a long policy to get most of the benefit. The `default-src 'self'` directive sets the baseline: everything on the page must come from your own site unless another rule says otherwise. On top of that, `script-src 'self'` allows scripts only from your own files, which blocks inline scripts and scripts from other sites. Adding `object-src 'none'` turns off old plugin content, `base-uri 'none'` stops an injected base tag from redirecting your relative links, and `frame-ancestors 'none'` prevents other sites from embedding yours in a frame, which protects against clickjacking.

## Why inline scripts are the catch

The strict part of that policy is `script-src 'self'`, and it only works if your pages contain no inline scripts or inline event handlers like `onclick`. That means moving your JavaScript into separate files and attaching events from there. It is a one-time effort, and it pays off because the policy then stays short and does not need workarounds. Policies that allow `'unsafe-inline'` for scripts lose most of their protection, since injected code is usually inline code.

## Fonts, styles and images

Real sites still load a few outside things. Google Fonts, for example, needs `style-src` to allow fonts.googleapis.com and `font-src` to allow fonts.gstatic.com. Inline styles are harder to avoid completely, and allowing them is a much smaller risk than allowing inline scripts, so many sites accept that compromise. For images, `img-src 'self' data:` covers your own files and small embedded ones.

## Rolling it out safely

The easiest way to get a policy right is to start with the `Content-Security-Policy-Report-Only` header, which reports what would have been blocked without actually blocking anything. Watch the browser console while you click through the site, fix or allow what shows up, and then switch to the enforcing header. After that, the same console is where blocked loads appear as violations, which makes it the first place to look when something stops working after a change.
