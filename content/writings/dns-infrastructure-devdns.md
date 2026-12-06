---
title: "DNS Infrastructure: devdns.vercel.app"
description: "Building and deploying the DNS infrastructure at devdns.vercel.app - serving gallery images, writings, and CLI tools for the portfolio ecosystem."
category: "infrastructure"
tags: ["dns", "vercel", "infrastructure", "gallery", "writings", "cli", "vercel"]
date: "2026-12-06"
published: true
featured: false
readingTime: "6 min read"
order: 5
---

# DNS Infrastructure: devdns.vercel.app

The DNS repo serves as the content backend for the portfolio ecosystem, hosting gallery images, writings metadata, and the gallery CLI tool at `devdns.vercel.app`.

## Architecture

The DNS repo is a static content repository that serves:

- **Gallery images** - Stored in `public/images/`, served directly via Vercel
- **Gallery metadata** - Stored in `public/json/`, served as JSON files
- **Writings** - Stored in `public/mds/`, served as Markdown files
- **Gallery index** - `gallery.json` aggregates all image metadata for portfolio consumption
- **CLI tool** - `cli/gallery-cli.sh` for managing gallery content
- **Status page** - `index.html` displays gallery status with visible/hidden content

## Content Flow

```
User adds image to DNS repo
  ↓
CI validates JSON + image existence
  ↓
Push to dev branch → GitHub Actions CI
  ↓
CI promotes dev → prod on both GitHub and GitLab
  ↓
Vercel deploys prod to devdns.vercel.app
  ↓
Portfolio fetches gallery.json from devdns.vercel.app
```

## Gallery JSON Format

The `gallery.json` file aggregates all gallery metadata:

```json
{
  "images": [
    {
      "filename": "nature1.jpg",
      "title": "Nature Scene 1",
      "description": "Peaceful natural landscape...",
      "category": "nature",
      "tags": ["nature", "landscape", "photography"],
      "date": "2026-11-26",
      "featured": false,
      "order": 1,
      "url": "/public/images/nature1.jpg",
      "hidden": false
    }
  ]
}
```

The portfolio fetches this JSON and renders the gallery dynamically.

## CLI Tool

The `cli/gallery-cli.sh` script provides terminal-based management:

```bash
# Clone the DNS repo
git clone https://github.com/bitzzzdev/dns.git
cd dns

# Make executable
chmod +x cli/gallery-cli.sh

# Run interactive mode
./cli/gallery-cli.sh
```

The CLI supports:
- Image upload with metadata (title, description, category, tags, date)
- JSON metadata file input
- Writings upload with markdown content
- Hide/unhide gallery images and writings
- Draft management for batch pushing
- Push to GitHub and GitLab remotes
- Termux/Android path support
- File browser with arrow key navigation

## Deployment

The DNS repo uses GitHub Actions CI:

1. Push to `dev` branch triggers CI
2. CI validates JSON syntax, writing frontmatter, and image existence
3. On success, pushes to GitLab `dev` branch
4. On success, promotes `dev` → `prod` on both GitHub and GitLab
5. Vercel deploys `prod` to `devdns.vercel.app`

The `prod` branch is the production branch, deployed to `devdns.vercel.app`.

## Why Separate DNS Repo?

The DNS repo is separate from the portfolio repo because:

- Content and code should be separate concerns
- The DNS repo can be updated independently of the portfolio
- Multiple portfolios could consume the same DNS content
- The CLI tool is specific to DNS content management
- Clear separation of infrastructure vs presentation