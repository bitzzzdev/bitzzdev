---
title: "Building DEVos: A Linux Port for Realme C11"
description: "Research notes on bringing native Linux to the Realme C11 2021 (RMX3231), including kernel analysis, bootloader work, and custom userspace development."
category: "development"
tags: ["linux", "android", "kernel", "embedded", "realme"]
date: "2026-11-28"
published: true
featured: false
readingTime: "8 min read"
order: 4
---

# Building DEVos: A Linux Port for Realme C11

**DEVos** is a research project to bring native Linux to the Realme C11 2021 (RMX3231), a budget MediaTek-powered smartphone. The goal isn't to replace Android—it's to explore what a minimal, purpose-built Linux userspace looks like on hardware that was never designed for it.

## Why the Realme C11?

The Realme C11 is a budget device with a MediaTek Helio G35 processor, 2GB of RAM, and 32GB of storage. These are modest specs by modern standards, which makes it an interesting target: if you can build a usable Linux system on hardware this constrained, the lessons apply to much more capable hardware too.

The device originally ships with Android 10 (Go edition), which is already stripped down. Replacing Android with a custom Linux userspace means dealing with a locked bootloader, proprietary firmware blobs, and a kernel that was never intended to boot anything other than Android.

## The boot chain

On MediaTek devices, the boot process looks like this:

1. **Preloader** - Initializes DRAM and loads the boot image
2. **lk (Little Kernel)** - Handles fastboot and basic hardware init
3. **Android kernel** - Boots the Android userspace
4. **init** - Starts Android services

For DEVos, the approach was to keep the preloader and lk intact, then replace the Android kernel and init with a custom Linux kernel and userspace. This avoids touching the bootloader, which would require unlocking it (and potentially tripping security fuses).

## Kernel challenges

The MediaTek kernel is heavily modified. Key challenges included:

- **Device Tree**: The MT6765 DTV describes hundreds of hardware blocks. Most are undocumented. I focused on the ones needed to boot: CPU, RAM, UART, storage, and display.
- **Display**: The panel uses a MIPI DSI interface. Getting a framebuffer working required reverse-engineering the panel init sequence from the Android kernel source.
- **Storage**: The eMMC is partitioned for Android's boot, system, vendor, and data partitions. DEVos boots from a custom boot image and stores its rootfs on a separate partition.

## The userspace

DEVos uses a minimal userspace built around BusyBox, with a custom init system written in shell script. There's no systemd, no desktop environment, and no graphical stack—just a shell and a few essential utilities.

Current capabilities:
- Boot to a shell prompt via UART (serial console)
- Mount filesystems (ext4, vfat)
- Basic networking (USB Ethernet via OTG)
- GPIO and hardware access via sysfs

## What this proves

You don't need expensive hardware to learn systems programming. A $100 smartphone contains an ARM CPU, RAM, storage, a display, and various peripherals. With enough patience, you can replace the entire software stack and learn how the hardware actually works.

DEVos is available on GitLab at `bitzzdev/devOs`. It's research code—expect rough edges, but it's a working proof that native Linux can run on budget MediaTek hardware.

## Next steps

The immediate priorities are:
1. Get the display working via DRM/KMS (currently UART only)
2. Add Wi-Fi support via MediaTek's proprietary driver
3. Build a minimal Wayland compositor for a graphical interface

Each of these is its own rabbit hole, but that's the point. Systems programming is about understanding the hardware, not just writing applications.