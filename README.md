# Em Dash Observer

A beautiful, interactive data visualization tracking em dash frequency in Reddit comments over nearly 20 years (2005-2025).

## Overview

This project visualizes the evolution of em dash usage in 22.3 billion Reddit comments, revealing how punctuation patterns have changed over time. The data shows a 47% increase in em dash usage, suggesting growing sophistication in online writing.

## Features

- **Modern, full-screen visualization** with glassmorphism design
- **Interactive D3.js charts** with zoom, pan, and hover tooltips
- **Three metric views**: Em dashes, regular dashes, or combined usage
- **Absolute vs. percentage toggle** to view raw counts or rates
- **Responsive design** optimized for all screen sizes
- **Dark mode support** with beautiful gradient backgrounds

## Tech Stack

- **Next.js 16** - React framework with static export
- **TypeScript** - Type-safe development
- **Tailwind CSS 4** - Modern utility-first styling
- **D3.js 7** - Interactive data visualization
- **Python 3** - Data processing pipeline

## Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run start
```

Visit `http://localhost:3000` to view the visualization.

## Data Processing

The raw Reddit data is processed using the Python script:

```bash
cd scripts
python3 process_data.py
```

This generates:
- `data/dash_sorted.csv` - Sorted chronological data
- `data/processed.json` - Optimized JSON for D3 visualization

## Project Structure

```
emdash-observer/
├── app/              # Next.js app directory
├── components/       # React components (D3 chart)
├── lib/              # Utilities and types
├── data/             # Raw CSV data
├── public/data/      # Processed JSON for web
└── scripts/          # Data processing scripts
```

## Dataset

- **Time Range**: December 2005 - May 2025 (19.5 years)
- **Total Comments**: 22.3 billion
- **Data Points**: 7,093 unique days
- **Em Dash Usage**: Increased from 0.121% to 0.178%

## Deployment

The project exports to static HTML/CSS/JS:

```bash
npm run build
```

Deploy the `out/` directory to:
- Vercel
- Netlify
- GitHub Pages
- Any static hosting service


