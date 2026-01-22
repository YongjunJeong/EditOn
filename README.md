# EditOn - Visual AI Website Editor

EditOn is a powerful, modern visual editor for web personalization. It allows users to modify website content, styles, and layout directly through an intuitive visual interface, powered by an intelligent agent script.

![EditOn Preview](https://via.placeholder.com/800x400?text=EditOn+Interface+Preview)

## ✨ Key Features

- **Visual Element Inspection**: Click any element to view and edit its hierarchy and styles.
- **Rich Styling Controls**: Modify typography, colors, spacing, and layout in real-time.
- **Drag & Drop Reordering**: intuitive drag-and-drop interface for rearranging DOM elements.
- **Smart Undo/Redo**: Robust history management that safely handles DOM manipulations.
- **Deep Hierarchy Navigation**: Breadcrumb navigation to select deeply nested containers.
- **Device Simulation**: Preview your changes on Desktop, Tablet, and Mobile viewports.
- **AI-Ready Architecture**: Built with a split-architecture (Parent Editor + Injected Agent) suitable for AI-driven modifications.

## 🛠️ Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router)
- **Language**: TypeScript
- **UI Library**: [Mantine UI](https://mantine.dev/)
- **Icons**: Tabler Icons
- **Agent Logic**: Vanilla JavaScript (Injected via Iframe)

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/EditOn.git
   cd EditOn
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## ARCHITECTURE

- **`src/components/Editor/VisualEditor.tsx`**: The main React application managing the UI state, sidebar, and communication bridge.
- **`public/agent-script.js`**: The lightweight agent injected into the target iframe. It handles:
    - DOM Event capturing (Click, Hover, Drag)
    - Action recording for Undo/Redo
    - Safe DOM manipulation (Insert, Delete, Style)
    - Communication with the parent window via `postMessage`.

## 🧪 Testing

This project includes an automated test suite powered by **TestSprite**.
To run tests:
```bash
# (Requires TestSprite MCP setup)
testsprite-mcp run
```

## 📝 License

MIT
