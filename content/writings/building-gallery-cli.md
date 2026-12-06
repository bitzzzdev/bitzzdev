---
title: "Building a Terminal-First Gallery CLI for Content Management"
description: "Building cli/gallery-cli.sh - an interactive CLI for managing gallery images and writings with JSON metadata, file browser navigation, and Termux/Android support."
category: "development"
tags: ["cli", "bash", "gallery", "writings", "dns", "termux", "android", "shell-scripting"]
date: "2026-12-06"
published: true
featured: false
readingTime: "8 min read"
order: 3
---

# Building a Terminal-First Gallery CLI for Content Management

Managing gallery images and writings shouldn't require a web interface. Sometimes you just want a command-line tool that works, especially when you're on Android or working from a terminal. That's why I built **cli/gallery-cli.sh** - an interactive CLI for managing gallery images and writings in the DNS repo.

## Why a CLI?

Web interfaces are great, but they require a browser, a mouse, and often a desktop environment. Sometimes you're on a phone running Termux, or you're SSH'd into a remote server, or you just want to type commands instead of clicking through menus.

The CLI tool was designed with these principles:

1. **Terminal-first** - Works in any terminal, including Termux on Android
2. **Interactive but scriptable** - Interactive mode for humans, command-line flags for automation
3. **JSON metadata** - Every image gets matching JSON metadata with title, description, category, tags, and date
4. **No dependencies beyond bash and jq** - Works on any Linux system, including Android with Termux

## Features

### Interactive Mode

The CLI presents an interactive menu:

```
=== GALLERY / WRITINGS CLI ===

1) Upload images      3) Hide image	   5) Unhide image      7) List content	     9) Push draft	 11) Exit
2) Upload writings    4) Hide writing	   6) Unhide writing    8) List drafts	    10) Push all drafts
```

### Image Upload

The image upload flow supports:

- **b** - Browse files with arrow key navigation
- **t** - Type file path manually (keeps accepting paths until Esc)
- **j** - Type JSON metadata path (attach metadata to existing images or add new)
- **d** - Done (proceed to metadata entry)
- **c** - Cancel

For metadata, you can either:
- **j** - Load from a JSON file
- **m** - Type manually (title, description, category, tags, date)

### JSON Metadata Support

The CLI reads JSON metadata files with the following fields:

```json
{
  "image_file": "/path/to/image.jpg",
  "title": "My Image",
  "description": "Description of the image",
  "category": "personal",
  "tags": ["tag1", "tag2"],
  "date": "2026-12-06"
}
```

The `image_file` field can be absolute or relative to the JSON file's directory. Tags are stored as a comma-separated string.

### Android/Termux Support

The CLI includes `termux_expand_path()` for Android storage path support, auto-detecting paths like `/sdcard`, `/storage/emulated/0`, etc.

### File Browser

The file browser uses `read -rsn1` for key capture with support for:
- Arrow keys for navigation
- Page Up/Page Down
- Ctrl+Up/Ctrl+Down
- Enter to select
- `b` to go back
- `q` to cancel

## Draft System

Changes can be saved as drafts for later pushing:

```bash
./cli/gallery-cli.sh --push draft-name
./cli/gallery-cli.sh --push-all
./cli/gallery-cli.sh --list
```

Drafts store staged changes as patches, including untracked files, so they survive checkout.

## Syntax Reference

Run `./cli/gallery-cli.sh --syntax` for a complete syntax reference.

## Getting Started

```bash
# Clone the DNS repo
git clone https://github.com/bitzzzdev/dns.git
cd dns

# Make the CLI executable
chmod +x cli/gallery-cli.sh

# Run interactive mode
./cli/gallery-cli.sh
```

The CLI is designed to work on any Linux system with bash and jq, including Android devices running Termux.