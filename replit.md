# Shahana Heritage Constitution

## Overview

This is a digital document viewer application for the "Shahana Heritage Constitution" - a comprehensive governance framework document containing 26 Annexures (A-Z) covering topics like emotional governance, respect architecture, communication protocols, conflict neutralization, and more. The application serves as a web-based reader that parses LaTeX content and presents it in an accessible, searchable format with a modern sidebar navigation interface.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Server**: Single Express server (`server.js`) running on port 5000
- **Content Parsing**: Custom LaTeX parser that converts `.tex` document content into structured HTML
  - Parses chapters, sections, and subsections from LaTeX markup
  - Converts LaTeX formatting to HTML for web display

### Frontend Architecture
- **Location**: Static files served from `/public` directory
- **Structure**: Traditional multi-page setup with separate HTML, CSS, and JS files
- **UI Pattern**: Two-panel layout with fixed sidebar navigation and scrollable content area
- **Styling**: Custom CSS with serif typography (Georgia/Times New Roman) and gold accent color scheme (#d4af37)
- **No build step**: Plain JavaScript without bundling or transpilation

### API Structure
- `GET /api/chapters` - Returns list of all chapters with metadata
- `GET /api/chapter/:id` - Returns full content for a specific chapter

### Design Decisions
- **LaTeX as source format**: The document appears to be authored in LaTeX, requiring server-side parsing. This allows maintaining a single authoritative source while serving web-friendly content.
- **Static file serving**: Express serves the `/public` directory for frontend assets, keeping the architecture simple without needing a separate frontend server.
- **No database**: Content is parsed from files rather than stored in a database, appropriate for document viewing use cases.

## External Dependencies

### NPM Packages
- **express** (^4.22.1) - Web server framework for Node.js

### CDN Resources (in root index.html)
- **Tailwind CSS** - Via CDN script tag for utility-first styling
- **Google Fonts** - Montserrat and Playfair Display font families

### No Database
The application currently has no database dependency. Content is parsed from source files at runtime.