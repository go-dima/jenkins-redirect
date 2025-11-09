# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- `npm run dev` - Build once for development
- `npm run watch` - Build in watch mode for development  
- `npm run build` - Build production version
- `npm test` - Run Jest tests
- `npm run storybook` - Start Storybook development server
- `npm run build-storybook` - Build Storybook for production

## Chrome Extension Architecture

This is a Chrome extension that bridges Jenkins CI/CD with GitHub repositories. The extension:

1. **Monitors GitHub pages** for repository/branch context
2. **Automatically detects** matching Jenkins jobs based on repo/branch names
3. **Displays build status** via badge icon and popup interface
4. **Provides quick navigation** between GitHub PRs/branches and Jenkins builds

### Core Components

**Background Service Worker** (`src/eventPage.ts`):
- Handles tab management and Jenkins job detection
- Maintains state mapping between GitHub tabs and Jenkins jobs
- Provides messaging interface for popup and content scripts
- Updates extension badge with build status

**Content Script** (`src/content.ts`):
- Injects Jenkins navigation buttons into GitHub PR pages
- Extracts branch information from GitHub DOM
- Renders React components directly in GitHub pages

**Popup Interface** (`src/popup/`):
- Shows recent Jenkins builds for current GitHub context
- Provides buttons to navigate to Jenkins job pages
- Built with React + Ant Design components

**State Management** (`src/shared.state.ts`):
- Maintains mapping between browser tabs and Jenkins jobs
- Tracks Jenkins server connectivity status
- Persists job URLs and build information

### Key Configuration

**Jenkins/GitHub URLs** (`src/settings.ts`):
- `JENKINS_URL`: Jenkins server base URL
- `TARGET_GITHUB_URL`: GitHub organization URL to monitor

**Job Matching Logic** (`src/eventPage.ts:getBranchJob`):
- Searches Jenkins jobs by repository name
- Attempts to find branch-specific builds
- Falls back to main branch if specific branch not found
- Encodes branch names to match Jenkins URL structure

### Build Output

Extension builds to `dist/` directory with:
- `js/popup.html` - Popup interface
- `js/contentScript.bundle.js` - Content script injection
- `js/eventPage.bundle.js` - Background service worker
- `contentStyles.css` - Injected styles

## Testing

Uses Jest with TypeScript support. Test files should be placed alongside source files with `.test.ts` extension.