# dom-tailor

누구나 별도의 코딩 지식 없이 브라우저 위에서 직접 웹사이트의 콘텐츠, 스타일, 레이아웃을 시각적으로 개인화(Personalize)할 수 있는 노코드(No-code) 웹 에디터입니다.

`dom-tailor`는 타겟 웹사이트(iframe 내부)에 자체 제작한 가벼운 Vanilla JS 에이전트를 주입하여 실제 DOM 요소들을 정밀하게 조작하며, React 기반의 호스트(Host) 대시보드가 이를 뒷받침하는 UI와 상태 관리를 담당합니다.

## 🚀 주요 기능 (Features)

- **시각적 에디팅**: 어떠한 웹 요소든 마우스로 클릭해 폰트, 여백(Margin/Padding), 색상 등을 즉시 수정할 수 있습니다.
- **DOM 계층 구조 탐색**: 브레드크럼(Breadcrumbs)을 이용해 복잡하게 얽힌 DOM 트리(예: `Parent > Div > Section`)를 직관적으로 파악하고 탐색합니다.
- **안전한 실행 취소/되돌리기 (Undo/Redo)**: 자체 설계된 커스텀 Action Stack이 모든 DOM 조작 내역을 기록하여, 실수해도 언제든 안전무결하게 되돌릴 수 있습니다.
- **실시간 디바이스 미리보기**: 데스크톱(Desktop), 태블릿(Tablet), 모바일(Mobile) 화면 크기를 뷰포트 토글 하나로 손쉽게 확인합니다.
- **출판 및 내보내기 (Publish & Export)**: 편집을 위해 띄워둔 인스펙터 UI나 에이전트 스크립트는 제외한, 순수하게 커스텀된 타겟 HTML 소스만을 온전히 저장합니다.
- **인터랙티브 스크립트 결합**: 특정한 요소에 브라우저 이벤트(`click`, `hover` 등)를 할당하여, 복잡한 JavaScript 액션을 클릭만으로 주입할 수 있습니다.

## 🏗️ 아키텍처 개요 (Architecture)

이 프로젝트는 크게 **Host (React 에디터 영역)** 와 **Guest (Iframe 에이전트 영역)** 두 가지 컨텍스트로 완벽히 분리되어 동작합니다.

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

## 🛠️ 기술 스택 (Tech Stack)

- **프레임워크**: Next.js 16 (App Router)
- **언어**: TypeScript
- **UI 라이브러리**: Mantine UI, Tabler Icons
- **에이전트 스크립트 형질**: Vanilla JavaScript
- **테스트 환경**: TestSprite

## 📦 시작하기 (Getting Started)

### 요구 사항 준비물
- Node.js 18.0.0 버전 이상 필수
- npm 또는 yarn 패키지 매니저

### 프로젝트 설치 및 로컬 개발 환경 띄우기

1. 깃허브 저장소를 클론(Clone)합니다:
   ```bash
   git clone https://github.com/YongjunJeong/dom-tailor.git
   cd dom-tailor
   ```

2. 필요 종속성(Dependencies)을 설치합니다:
   ```bash
   npm install
   ```

3. 개발(Development) 서버를 실행시킵니다:
   ```bash
   npm run dev
   ```

4. [http://localhost:3000](http://localhost:3000) 링크로 들어가 에디터 대시보드를 확인합니다.

## 🧪 테스트 방법 (Testing)

이 프로젝트는 신뢰성 확보를 위해 자동화된 E2E(End-to-End) 및 유닛 테스트 환경으로 **TestSprite**를 채택했습니다.

```bash
# TestSprite MCP 환경 내에서 테스트를 실행하는 커맨드입니다:
testsprite-mcp run
```

