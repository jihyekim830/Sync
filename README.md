# Sync

> **함께 대화하며 연결되는 공간, Sync**
>
> Sync는 실시간 채팅 플랫폼입니다.
> 초대 코드 하나로 간편하게 모여 대화를 나눌 수 있습니다.

- **배포 URL**: https://sync.jihyekim830.workers.dev/ _(테스트 로그인 지원)_

**채팅방 생성 및 입장**

![채팅방 생성 및 입장](./readme-assets/create-and-enter.gif)

**실시간 채팅**

![실시간 채팅](./readme-assets/message.gif)

## 주요 기능

### 1. 사용자 인증

- 이메일 기반 회원가입
- 로그인, 로그아웃 및 회원 탈퇴
- 액세스 토큰 만료 시 토큰 리프레시
- 비로그인/비인가 사용자의 페이지 접근 및 API 요청 차단

### 2. 채팅방 관리

- 채팅방 생성 및 초대 코드 발급
- 채팅방 입장 및 퇴장
- 참여자 입장/퇴장 시 목록 실시간 동기화
- 참여자 온/오프라인 상태 표시
- 모든 참여자 퇴장 시 채팅방 및 관련 에셋 정리

### 3. 실시간 채팅

- 텍스트/이미지 메시지 실시간 전송 및 수신
- 메시지 낙관적 업데이트 및 전송 실패 시 재전송
- 이미지 업로드 전 용량 최적화 (리사이징 및 WebP 변환)

## 기술 스택 및 선택 이유

### Frontend

- **Next.js 16**: DB 쿼리, 인증 및 권한 검증 로직을 클라이언트에 노출하지 않고 서버에서 처리
- **TypeScript**: 타입 안정성 확보
- **TanStack Query**: 서버 상태 관리 및 데이터 캐싱
- **Zustand**: 클라이언트 전역 상태 관리
- **Tailwind CSS**: 유틸리티 클래스 기반의 빠른 스타일링
- **Shadcn UI**: 접근성을 갖춘 UI 컴포넌트의 빠른 구축

### Backend & Infra

- **Supabase**: 별도 서버 구축 없이 Auth, Database, Realtime, Storage 통합 활용
- **Cloudflare Workers**: 별도 인프라 관리 없이 서버리스 애플리케이션 배포 및 운영

## 아키텍처

### 1. 시스템 구조

```mermaid
flowchart LR
    Client["Client (Browser)"]
    Server["Next.js Server<br/>(Cloudflare Workers)"]
    Auth["Supabase Auth"]
    DB["Supabase Database"]
    Storage["Supabase Storage"]
    Realtime["Supabase Realtime"]

    Client -- "HTTPS" --> Server
    Client <== "WebSocket" ==> Realtime
    Server --> Auth
    Server --> DB
    Server --> Storage
```

### 2. 디렉토리 구조

FSD(Feature-Sliced Design) 아키텍처를 기반으로 구성했습니다. 레이어 간 의존성 규칙은 `eslint-plugin-boundaries`로 검증했습니다.

```text
src/
├── app/          # 라우팅, 레이아웃, API Routes
├── widgets/      # 독립적인 UI 컴포넌트
├── features/     # 서비스 기능
├── entities/     # 주요 데이터 타입 및 API 함수
├── shared/       # 공통 컴포넌트 및 유틸리티
└── proxy.ts      # 인증 및 접근 제어 미들웨어
```

## 트러블슈팅 및 기술적 고민

### 1. 빈 채팅방의 Storage 에셋 정리

- **배경 및 고민**
  - 모든 참여자가 퇴장하면 DB 트리거가 채팅방과 메시지를 삭제하지만, `Storage`의 이미지 파일은 별도로 삭제해야 합니다. 그러나 퇴장한 사용자의 권한으로는 채팅방 존재 여부를 확인하거나 에셋을 삭제할 수 없었습니다.
  - 에셋 정리는 퇴장 이후 조건에 따라 실행해야 하는 후속 작업이지만, 퇴장 요청에 대한 응답을 내려주기 전에 처리하면 에셋 개수에 따라 응답 대기 시간이 길어질 수 있었습니다.
- **해결**
  - 기존 권한 정책을 완화하지 않고, 관리 작업용 `Admin Client`를 새로 구현하여 채팅방 존재 여부 조회 및 에셋 삭제를 처리했습니다.
  - `Next.js`의 `after` API를 활용하여 퇴장 응답을 반환한 뒤, 조건에 따라 에셋을 정리하도록 구현했습니다.

### 2. 클라이언트 전역 상태 일괄 초기화

- **배경 및 고민**
  - 로그아웃, 회원 탈퇴 등 여러 `feature`에 동일한 상태 초기화 로직이 구현되어 있었습니다.
  - 이를 해결하기 위해 `shared` 레이어에 공통 초기화 함수를 두려 했으나, FSD의 레이어 간 의존성 규칙상 `shared`에서는 상위 레이어인 `entity`를 참조할 수 없었습니다.
- **해결**
  - `shared` 레이어에 초기화 함수를 등록 및 실행하는 공통 모듈을 두고, 각 `entity`가 자신의 초기화 함수를 직접 등록하도록 구성했습니다.
  - 이를 통해 `shared`가 `entity`를 참조하지 않고도 여러 `feature`에서 동일한 상태 초기화 함수를 재사용할 수 있게 했습니다.

## 테스트 및 코드 품질 관리

### 1. 테스트

- `Vitest`와 `React Testing Library`를 활용해 단위 테스트를 작성했습니다.
- 주요 기능의 정상 동작과 예외 케이스를 중심으로 검증했습니다.

### 2. 코드 품질 관리 및 CI

- **린팅 및 포맷팅**: `ESLint`로 코드 컨벤션 준수 여부를 검사하고, `Prettier`로 코드 스타일을 통일했습니다.
- **Git Hook**: `Husky`를 활용해 Commit 단계에서는 린트와 커밋 메시지 검증을, Push 단계에서는 전체 코드 검증 스크립트를 실행하도록 구성했습니다.
- **CI**: `GitHub Actions`를 통해 Push나 PR 생성 시 린트, 타입 체크, 테스트, 빌드 스크립트가 자동 실행되도록 구성했습니다.
