# EditOn - 시각적 웹 개인화 에디터 (Visual Web Personalization Editor)

**EditOn**은 기술적 지식이 없는 사용자도 웹사이트의 콘텐츠, 스타일, 레이아웃을 직관적으로 수정할 수 있도록 돕는 **No-Code 웹 에디터**입니다.

강력한 **Agent Script**가 대상 웹사이트(Iframe)에 주입되어 DOM을 직접 제어하며, React 기반의 세련된 대시보드를 통해 변경 사항을 실시간으로 관리합니다.

## ✨ 주요 기능 (Key Features)

### 1. 직관적인 시각적 편집 (Visual Editing)
- 웹사이트의 요소를 클릭하기만 하면 편집 모드로 진입합니다.
- **Typography**: 폰트 크기, 색상, 정렬 등 텍스트 스타일을 손쉽게 변경할 수 있습니다.
- **Layout & Spacing**: 마진(Margin), 패딩(Padding), 보더(Border) 등을 UI 컨트롤러로 정밀하게 조정합니다.

### 2. 정밀한 요소 선택 (Deep Hierarchy Navigation)
- 복잡한 중첩 구조(DOM Tree)를 가진 요소도 문제없습니다.
- **Breadcrumbs** 기능을 통해 `Parent > Div > Section` 등으로 상위 요소를 쉽게 탐색하고 선택할 수 있습니다.

### 3. 안전한 실행 취소 및 복구 (Robust Undo/Redo)
- 편집 중 실수가 발생해도 걱정 없습니다.
- 자체 구현된 **Action Stack** 시스템이 DOM 조작 기록을 관리하여, 삭제되거나 변경된 요소를 100% 안전하게 이전 상태로 되돌립니다.

### 4. 반응형 디바이스 미리보기 (Device Simulation)
- **Desktop, Tablet, Mobile** 뷰포트 전환을 지원합니다.
- 각 디바이스 환경에서 웹사이트가 어떻게 보이는지 에디터 내에서 즉시 확인할 수 있습니다.

### 5. 드래그 앤 드롭 (Drag & Drop)
- 요소의 위치를 마우스 드래그만으로 자유롭게 재배치할 수 있습니다.

### 6. 개인화 버전 저장 (Publish & Save)
- 수정한 웹사이트를 **[Publish]** 버튼 하나로 저장할 수 있습니다.
- 에디터 UI나 불필요한 스크립트를 자동으로 제거하고, **순수한 HTML 파일**로 추출하여 서버에 저장합니다.
- 저장된 페이지는 즉시 URL로 접근 가능하여, 특정 타겟 사용자에게 서빙할 준비를 마칩니다.
### 7. 인터랙티브 스크립팅 (Interactive Scripting)
- 정적인 디자인 수정을 넘어, 사용자의 행동에 반응하는 동적인 기능을 추가할 수 있습니다.
- **다양한 이벤트 트리거**: `Click`, `Hover`, `Form Submit`, `Focus` 등 풍부한 브라우저 이벤트를 지원합니다.
- **다중 인터랙션**: 하나의 요소에 여러 개의 이벤트를 동시에 연결하여 복합적인 동작을 구현할 수 있습니다. (예: 클릭 시 알림 + 마우스 오버 시 로깅)

### 8. 편집 및 브라우징 모드 (Edit vs Browse Mode)
- **Edit Mode**: 요소를 선택하고 스타일을 수정하는 편집 전용 모드입니다.
- **Browse Mode**: 실제 사용자가 보는 것과 동일하게 웹사이트를 탐색하고, 작성한 스크립트(Interaction)를 테스트할 수 있는 미리보기 모드입니다.

---

## 🛠️ 기술 스택 (Tech Stack)

### Core Integration
- **Next.js 16 (App Router)**: 최신 React 기능과 서버 컴포넌트 활용.
- **TypeScript**: 엄격한 타입 시스템을 통한 안정적인 개발.
- **Mantine UI**: 모던하고 일관된 디자인 시스템 구축.

### Agent Architecture
- **Vanilla JavaScript Agent**: 외부 라이브러리 의존성 없이 가볍고 빠른 DOM 제어 스크립트.
- **PostMessage Bridge**: React(부모)와 Iframe(자식) 간의 안전한 양방향 통신 프로토콜 구현.
- **Shadow DOM / Overlay**: 원본 웹사이트의 레이아웃에 영향을 주지 않는 독립적인 편집 UI 레이어.

---

## 📂 프로젝트 구조 (Architecture)

이 프로젝트는 크게 **Editor(Host)** 와 **Agent(Guest)** 두 부분으로 나뉠 수 있습니다.

```bash
📦 web-personalization-next
├── 📂 src/components/Editor
│   └── 📄 VisualEditor.tsx    # [Host] 에디터 UI 및 상태 관리 (React)
├── 📂 public
│   └── 📄 agent-script.js     # [Guest] Iframe에 주입되는 DOM 제어 에이전트
├── 📂 testsprite_tests         # [Test] 자동화된 E2E/Unit 테스트 스위트
└── ...
```

---

## 🚀 시작하기 (Getting Started)

로컬 환경에서 EditOn을 실행하는 방법입니다.

### 요구 사항 (Prerequisites)
- **Node.js**: 18.0.0 이상
- **npm** 또는 **yarn**

### 설치 및 실행 (Installation)

1. 리포지토리를 복제합니다.
   ```bash
   git clone https://github.com/YongjunJeong/EditOn.git
   cd EditOn
   ```

2. 의존성 라이브러리를 설치합니다.
   ```bash
   npm install
   ```

3. 개발 서버를 실행합니다.
   ```bash
   npm run dev
   ```

4. 브라우저에서 `http://localhost:3000`으로 접속하여 에디터를 확인합니다.

---

## 🧪 테스트 (Testing)

이 프로젝트는 **TestSprite**를 이용한 자동화 테스트가 적용되어 있습니다. Undo/Redo, 스타일 적용 등 핵심 기능의 안정성을 보장합니다.

```bash
# TestSprite MCP가 설정된 환경에서 실행 가능
testsprite-mcp run
```


