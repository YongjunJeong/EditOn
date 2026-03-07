# dom-tailor

A visual, no-code web editor that allows anyone to personalize website content, styles, and layouts directly from the browser. 

dom-tailor injects a lightweight Vanilla JS Agent into the target website (via iframe) to manipulate the DOM, while a React-based host dashboard handles the UI and state management.

## 🚀 Features

- **Visual Editing**: Click any element to edit its typography, margin, padding, colors, and more.
- **Deep Hierarchy Selection**: Navigate complex DOM structures easily using breadcrumbs (e.g., `Parent > Div > Section`).
- **Robust Undo/Redo**: A custom Action Stack tracks every DOM manipulation, ensuring you can safely revert mistakes.
- **Device Preview**: Instantly switch between Desktop, Tablet, and Mobile viewports.
- **Drag & Drop**: Reposition elements freely by dragging them across the page.
- **Publish & Export**: Save the modified website as pure HTML without the editor UI or injected scripts.
- **Interactive Scripts**: Add browser event listeners (`click`, `hover`, etc.) to trigger dynamic actions.

## 🏗️ Architecture

The project is split into two main contexts: the **Host (Editor)** and the **Guest (Agent)**.

```mermaid
sequenceDiagram
    participant Host as React UI (Host)
    participant Guest as Iframe (Guest)
    participant Target as Target DOM
    
    Note over Host: Next.js / Mantine
    Note over Guest: agent-script.js
    
    Host->>Guest: postMessage (UPDATE_STYLE)
    Guest->>Target: Apply inline styles
    Guest-->>Host: postMessage (ELEMENT_SELECTED)
```

### Core Components
- **Host (`src/components/Editor`)**: The React application that renders the sidebar, top navigation, and settings.
- **Guest (`public/agent-script.js`)**: A zero-dependency script injected into the target iframe. It handles element highlighting, selection, and direct DOM manipulation.
- **Bridge**: The Host and Guest communicate securely using the `window.postMessage` API.

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **UI Library**: Mantine UI, Tabler Icons
- **Agent**: Vanilla JavaScript
- **Testing**: TestSprite

## 📦 Getting Started

### Prerequisites
- Node.js 18.0.0 or higher
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/YongjunJeong/dom-tailor.git
   cd dom-tailor
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) to view the editor.

## 🧪 Testing

This project uses **TestSprite** for automated E2E and unit testing.

```bash
# Run tests via the TestSprite MCP environment
testsprite-mcp run
```
