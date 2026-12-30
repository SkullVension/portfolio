<div align="center">

# 💀 SkullVension — Portfolio

**A fast, responsive developer portfolio with a blog, project showcase, admin panel, and a serverless backend.**

[![Live Site](https://img.shields.io/badge/Live-skullvension.pages.dev-6C5CE7?style=for-the-badge&logo=cloudflare&logoColor=white)](https://skullvension.pages.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge)](LICENSE)
[![Stars](https://img.shields.io/github/stars/SkullVension/portfolio?style=for-the-badge&color=f59e0b)](https://github.com/SkullVension/portfolio/stargazers)

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare_Pages-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

[**View Live Site**](https://skullvension.pages.dev) · [**Report a Bug**](https://github.com/SkullVension/portfolio/issues) · [**Request a Feature**](https://github.com/SkullVension/portfolio/issues)

</div>

---

## 🎯 Overview

Welcome to the official source code for **portfolio**, a personalized, feature-rich website designed and maintained by SkullVension. It serves as a central hub to showcase my projects, publish blog posts, and demonstrate my technical capabilities.

The site is built with performance, responsiveness, and clean design in mind. It works as both a digital resume and an interactive space where visitors can explore my latest work, read updates, and get in touch. Under the hood it uses plain HTML, CSS, and vanilla JavaScript, with custom serverless functions and asset handling, so it stays fast, lightweight, and easy to maintain. The repository is optimized for modern Jamstack deployment platforms such as Cloudflare Pages and Vercel.

---

## ✨ Features

- 🖥️ **Responsive Portfolio Layout**: Adapts smoothly to desktop, tablet, and mobile viewports, so the site looks right on any device.
- 📝 **Integrated Blog System**: Built-in blogging powered by Markdown files and an RSS feed, making it easy to publish new posts and let readers subscribe.
- 📂 **Project Showcase**: A dedicated section with its own pages highlighting key software projects, tools, and repositories.
- 🔐 **Admin Interface**: A private `admin/` dashboard for managing projects, blog posts, and images without editing files by hand. Changes are committed to this repository through the GitHub API.
- ⚡ **Edge & Serverless Ready**: Ships with configuration for modern deployment environments, including `_headers`, `functions/`, and `vercel.json`, so the site runs on Cloudflare Pages or Vercel. The admin panel needs a few environment variables (see below).
- 🔍 **SEO Optimized**: Pre-configured with a sitemap, `robots.txt`, and RSS XML feed for better search engine visibility.
- 🧭 **Custom 404 Page**: A friendly error page so visitors who hit a dead link are never left stranded.

---

## 🛠️ Tech Stack

The project deliberately avoids frameworks and external packages. Everything is plain, readable code that loads quickly and can be understood at a glance.

- **Markup & Styling**: HTML5 and CSS3
- **Scripting**: Modern vanilla JavaScript
- **Backend**: Serverless and edge functions (`functions/` for Cloudflare Pages, `api/` for Vercel)
- **Build Tooling**: Plain Node.js scripts in `scripts/`, with zero external dependencies
- **Data & Content**: Static Markdown/JSON-based content in `content/`
- **Deployment & Hosting**: Cloudflare Pages / Vercel

---

## 📁 Project Structure

Here is an overview of the primary directories and files in the repository:

```text
portfolio/
├── 404.html            # Custom error page
├── _headers            # HTTP response headers (security and caching)
├── .dev.vars.example   # Example environment variables for the admin panel
├── admin/              # Admin dashboard
├── api/                # Vercel adapter for the admin API
├── assets/img/         # Images, icons, and static media
├── blog/               # Generated blog pages
├── content/            # Source content: projects.json and blog/*.md
├── css/                # Stylesheets
├── functions/          # Cloudflare Pages Functions (the admin API)
├── index.html          # Main landing page
├── js/                 # Client-side JavaScript
├── LICENSE
├── package.json        # Project metadata and build script
├── projects/           # Generated projects page
├── robots.txt          # Search engine crawler instructions
├── rss.xml             # RSS feed (generated)
├── scripts/            # Build and utility scripts
├── sitemap.xml         # XML sitemap (generated)
└── vercel.json         # Vercel build configuration and headers
```

---

## 🚀 Getting Started

### Prerequisites

To run and develop this project locally, make sure you have the following installed:

- **[Node.js](https://nodejs.org/)** (LTS recommended), used to run the build scripts and the local server
- **[Git](https://git-scm.com/)**

The project has **no external dependencies**, so there is nothing to install from npm.

### Installation

Follow these steps to set up the repository on your machine:

**1. Clone the repository**

```bash
git clone https://github.com/SkullVension/portfolio.git
cd portfolio
```

**2. Set up environment variables (admin panel only)**

The public site needs no configuration. To use the admin panel locally, copy the example file and fill in your own values:

```bash
cp .dev.vars.example .dev.vars
```

> [!IMPORTANT]
> Never commit `.dev.vars`. It holds secrets and is excluded by `.gitignore`.

### Usage

To view and test the website locally, start a lightweight development server (or use an extension like Live Server in VS Code):

```bash
npx serve .
```

Then open your browser and go to:

```text
http://localhost:3000
```

> [!TIP]
> To test the admin panel and its API locally with your `.dev.vars` values, use [Wrangler](https://developers.cloudflare.com/workers/wrangler/): `npx wrangler pages dev .`

### Build

The project has a single build command that runs three Node.js scripts from the `scripts/` folder in order (`build.js`, `build-source.js`, and `build-public.js`):

```bash
npm run build
```

It writes the deployable site to the `dist/` folder. Because the scripts use only Node's built-in features, no `npm install` is needed beforehand.

---

## 🔌 API & Backend

The backend is a small API used only by the admin panel. It handles logging in and out, reading and saving projects, creating, editing, and deleting blog posts, and uploading images. Saves are committed to this repository through the GitHub API, which triggers a new deployment.

The code lives in `functions/api/`, which Cloudflare Pages runs as Pages Functions. The `api/` folder is a thin adapter that runs the same code on Vercel. Everything except logging in requires a signed-in admin session.

Secrets such as the GitHub token and session key are never hard-coded. They are read from environment variables, which you define locally in `.dev.vars` and in your hosting provider's dashboard for production.

---

## 🌐 Deployment

The live site is hosted on **Cloudflare Pages**, and the repository also includes a `vercel.json` so it can be deployed to Vercel as well. Because the site is mostly static and has no dependencies, deployment is quick and straightforward.

1. Fork or clone this repository.
2. Create a new project on [Cloudflare Pages](https://dash.cloudflare.com/) (or [Vercel](https://vercel.com/)) and connect your repo.
3. Set the build command to `npm run build` and the output directory to `dist`.
4. Add the environment variables from `.dev.vars.example` in the project settings.
5. Deploy. Every push to `main` automatically triggers a fresh deployment.
6. On Cloudflare Pages, open the project's **Metrics** tab and enable **Web Analytics**. The CSP in `_headers` and `vercel.json` already allows the injected beacon (`static.cloudflareinsights.com` and `cloudflareinsights.com`), so no code snippet or token is needed.

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! If you spot a bug or have an idea to improve the site, feel free to open an issue or send a pull request.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m "Add some AmazingFeature"`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for more information.

---

<div align="center">

**SkullVension**

[![GitHub](https://img.shields.io/badge/GitHub-SkullVension-181717?style=for-the-badge&logo=github)](https://github.com/SkullVension)
[![Website](https://img.shields.io/badge/Website-skullvension.pages.dev-6C5CE7?style=for-the-badge&logo=googlechrome&logoColor=white)](https://skullvension.pages.dev)

⭐ If you like this project, consider giving it a star!

</div>
