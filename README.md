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

### 🏗️ 주요 컴포넌트 구조 (리팩토링 완료)
기존의 거대한 메인 React `Host` 파일은 유지보수가 쉽도록 다음과 같이 분리되어 작동합니다 (`src/components/Editor/` 기준):
- **`VisualEditor.tsx`**: 상태 관리와 `postMessage` 이벤트 리스닝을 총괄하는 오케스트라 지휘자 컨트롤러입니다.
- **`components/EditorTopBar.tsx`**: 상단 네비게이션, 기기 모드 전환, 퍼블리시 기능을 담당합니다.
- **`components/EditorSidebar.tsx`**: 선택된 엘리먼트의 속성(Typography, Appearance, Interactions 등)을 검사/조작하는 우측 인스펙터입니다.
- **`components/EditorModals.tsx`**: 컴포넌트 삭제 및 삽입 관련 다이얼로그 팝업들을 관리합니다.
- **`types/index.ts`**: `SelectedElement` 등 공통적으로 사용되는 타입 인터페이스 모음입니다.

- **Guest (`public/agent-script.js`)**: 대상 Iframe에 주입되어 DOM을 직접 제어하고, 이벤트를 캡처하여 메인 에디터로 메시지를 보내는 핵심 Vanilla JS 스크립트입니다.
- **Bridge 통신**: Host(React)와 Guest(Iframe)는 브라우저 내장 `window.postMessage` API를 통해 안전하고 신속하게 상태를 교환합니다.

## 🤖 외부 에이전트 스킬 (Agent Skills)
해당 프로젝트는 효과적인 개선 작업과 코드 작성을 위해 로컬 환경(`.agents/skills/`)에 여러 외부 에이전트 스킬을 연동하여 관리하고 있습니다.
- `obra/superpowers`
- `blader/humanizer`: 장황한 문장 등을 사람처럼 다듬는 스킬 (README 작성 등에 기여)
- `nextlevelbuilder/ui-ux-pro-max-skill`: UI/UX 디자인 가이드 인텔리전스
- `vercel-labs/skills`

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
