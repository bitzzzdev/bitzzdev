---
title: "Building a Bento Design System"
description: "Notes on building a bento-style grid layout for portfolio sites, including CSS Grid techniques, responsive behavior, and accessibility considerations."
category: "development"
tags: ["css", "grid", "design-system", "web-development"]
date: "2026-12-01"
published: true
featured: false
readingTime: "5 min read"
order: 5
---

# Building a Bento Design System

Bento grids—those tile-based layouts inspired by Japanese bento boxes—have become a common pattern in modern portfolios and dashboards. They work well because they can fit content of different sizes into a regular grid while maintaining visual hierarchy.

I built a bento layout for this portfolio's project grid. Here's how it works.

## The CSS

The core of the layout is CSS Grid with `auto-fill` and `minmax`:

```css
.gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
  margin: 0 var(--text-inset);
}
```

`auto-fill` creates as many columns as will fit in the available space. `minmax(280px, 1fr)` means each column is at least 280px wide but can grow to fill available space. On a phone, you get one column. On a desktop, you might get four or five.

## Item sizing

Not every item should be the same size. Bento grids look better when some items are larger than others:

```css
.gallery-item.featured {
  grid-column: span 2;
  grid-row: span 2;
}
```

This lets featured projects take up more visual space while smaller items fill the gaps around them.

## Accessibility

A grid layout can confuse screen readers if items are placed out of document order. I keep the DOM order consistent with visual order and use `aria-label` on each item:

```html
<figure
  key={img.filename}
  className="gallery-item"
  data-category={img.category.toLowerCase()}
  role="listitem"
  aria-label={`View ${img.title}`}
>
```

The `role="listitem"` and `aria-label` make the grid navigable for screen reader users.

## Lessons

**Don't fight the grid.** CSS Grid is powerful, but trying to force every item into a specific cell creates brittle layouts. Let the grid handle placement and use `span` sparingly for emphasis.

**Test at multiple breakpoints.** A layout that looks good at 1440px might break at 1024px. Test at common breakpoints: 320px, 768px, 1024px, 1440px, and 1920px.

**Keep items independent.** Each grid item should be self-contained. Don't rely on sibling positioning or absolute positioning within the grid container.

The gallery page on this site uses this same approach. You can view the source at `bitzzdev/bitzzdev` on GitLab.

## Next steps

I'm experimenting with:
- Masonry-style layouts using CSS `grid-template-rows: masonry` (experimental, browser support is limited)
- Aspect-ratio based sizing for consistent thumbnail dimensions
- Hover states that reveal additional metadata without layout shifts
