---
title: "Building Lightweight Linux Tools in Rust"
description: "Notes on building quickShelf, a Rust-based Wayland desktop widget, and lessons learned about binary size, startup time, and resource usage."
category: "development"
tags: ["rust", "linux", "wayland", "waybar", "desktop"]
date: "2026-11-25"
published: true
featured: true
readingTime: "6 min read"
order: 3
---

# Building Lightweight Linux Tools in Rust

Over the past few months, I've been building **quickShelf**, a Rust-based Wayland desktop widget and Waybar popover for pinned app shortcuts, image drop previews, and quick access to media and launcher actions. The goal was simple: create something that starts instantly, uses almost no memory, and disappears when you don't need it.

## Why Rust for desktop widgets?

The obvious choice for a Linux desktop widget might be Python or JavaScript with GTK or Electron. But those come with runtime overhead that defeats the purpose of a lightweight utility. Rust compiles to native code, has no garbage collector pauses, and produces small binaries.

quickShelf compiles to a single binary under 2MB. It starts in under 50 milliseconds and idles at roughly 15MB of RSS memory. Compare that to an Electron-based widget, which would easily consume 200MB+ just to show a few buttons.

## The architecture

The widget is split into two parts:

1. **The widget** - A Wayland layer surface rendered with `cairo` for drawing. It sits on top of other windows but doesn't steal focus.
2. **The popover** - A Waybar module that launches the widget when clicked, passing the clicked item's metadata via command-line arguments.

Communication between the two happens through DBus and temporary files in `/tmp`. This keeps the architecture simple and debuggable.

## What I learned

**Binary size matters more than you think.** A 5MB difference in binary size translates to noticeable differences in cold start time, especially on older hardware. I stripped debug symbols and used `strip` on the release binary, cutting about 30% off the final size.

**Wayland is different from X11.** Layer surfaces, subsurfaces, and output management all behave differently than X11 windows. The learning curve is steeper, but the result is more predictable behavior on modern compositors like Hyprland and Sway.

**Don't over-engineer.** The first version of quickShelf tried to do too much: image previews, media controls, system monitoring, and app launching. I stripped it down to just pinned shortcuts and image previews. The result is faster, simpler, and actually useful.

## The code

quickShelf is open source and available on GitLab at `bitzzdev/quickShelf`. It's licensed under MIT and welcomes contributions.

If you're building something similar, my advice is: start with a single binary, keep dependencies minimal, and measure memory usage early. Lightweight software isn't accidental—it's a series of small decisions to say "no" to bloat.