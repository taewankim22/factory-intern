# Language Addition Guide

이 문서는 FACTORY X에 새 언어를 추가할 때 따라야 하는 개발 가이드입니다.

기존에는 locale, 로그인 후 언어 이동, 설정 화면 언어 목록, 백엔드 사용자 언어 타입이 여러 파일에 흩어져 있어 새 언어를 추가할 때 누락이 생기기 쉬웠습니다. 현재 구조는 `frontend/src/i18n/supported-languages.ts`를 중심으로 언어 메타데이터를 관리하도록 정리되어 있습니다.

## Current Structure

### Frontend language registry

지원 언어의 기준 파일은 다음입니다.

```text
frontend/src/i18n/supported-languages.ts
```

이 파일은 아래 값을 함께 관리합니다.

- `code`: URL locale과 저장용 언어 코드. 예: `ko`, `en`, `vi`, `id`
- `nativeName`: 설정 화면에 표시할 언어명
- `countryCode`: 설정 화면에 표시할 국가 코드
- `backendAliases`: 백엔드가 과거 문자열을 내려줄 때 처리할 alias. 예: `korean`, `vietnamese`
- `locales`: Next.js routing에 쓰이는 locale 목록
- `normalizeLanguageCode`: 백엔드 언어 문자열을 프론트 locale로 정규화하는 함수
- `getSupportedLanguage`: 설정 화면에서 선택된 언어 객체를 찾는 함수

새 언어를 추가할 때는 가능하면 이 파일만 확장하고, 각 화면에서 별도의 `languageMap`이나 `codeMap`을 새로 만들지 않습니다.

### Frontend routing and message loading

라우팅과 메시지 로딩은 다음 파일에서 처리합니다.

```text
frontend/src/i18n/config.ts
```

`config.ts`는 `supported-languages.ts`의 `locales`를 사용하고, locale별 메시지 파일을 정적으로 import합니다. 새 언어를 추가하면 이 파일의 `messageLoaders`에 해당 locale의 메시지 파일 import를 추가해야 합니다.

예:

```ts
id: async () => ({
  baseMessages: (await import('../messages/id.json')).default,
  withoutLayoutMessages: (await import('../messages/without-layout-id.json'))
    .default,
}),
```

### Translation files

메시지 파일은 두 그룹입니다.

```text
frontend/src/messages/{locale}.json
frontend/src/messages/without-layout-{locale}.json
```

예를 들어 인도네시아어는 다음 두 파일이 필요합니다.

```text
frontend/src/messages/id.json
frontend/src/messages/without-layout-id.json
frontend/src/messages/ne.json
frontend/src/messages/without-layout-ne.json
```

`{locale}.json`은 로그인 후 레이아웃이 있는 화면의 메시지를 담당하고, `without-layout-{locale}.json`은 로그인, 회원가입, 비밀번호 찾기처럼 레이아웃 없는 화면의 메시지를 담당합니다.

### Language sync

로그인 후 사용자 언어에 맞춰 URL locale을 바꾸는 로직은 다음 파일에서 처리합니다.

```text
frontend/src/app/[locale]/(without-layout)/login/page.tsx
frontend/src/components/locale-sync.tsx
```

이 두 파일은 `normalizeLanguageCode`를 사용해야 합니다. 새 언어마다 별도의 local map을 추가하지 않습니다.

### Language setting UI

설정 화면의 언어 목록은 다음 파일입니다.

```text
frontend/src/app/[locale]/(with-layout)/setting/system-setting/general/language-setting.tsx
```

이 화면은 `SUPPORTED_LANGUAGES`를 순회해서 표시합니다. 새 언어를 추가할 때 이 화면에 별도 배열을 추가하지 않습니다.

### Backend user language

백엔드 사용자 언어 저장은 다음 파일들이 담당합니다.

```text
backend/user/models.py
backend/user/schemas/inbound.py
backend/user/schemas/outbound.py
backend/user/api.py
backend/user/migrations/
```

새 언어를 추가할 때는 다음을 맞춰야 합니다.

- `User.LanguageChoice`에 새 언어 추가
- `UserUpdateIn.language` Literal에 새 언어 코드와 alias 추가
- `/v1/auth/me` 응답 schema에 `language` 포함
- `update_user`에서 alias를 저장용 코드로 정규화
- migration 생성 또는 수정

## How To Add A New Language

아래 예시는 태국어 `th`를 추가한다고 가정합니다.

### 1. Add language metadata

`frontend/src/i18n/supported-languages.ts`에 언어를 추가합니다.

```ts
{
  code: 'th',
  nativeName: 'ไทย',
  countryCode: 'TH',
  backendAliases: ['thai'],
},
```

여기까지 하면 `locales`, `UserLanguageType`, `normalizeLanguageCode`가 자동으로 새 언어를 포함합니다.

### 2. Add message files

다음 파일을 추가합니다.

```text
frontend/src/messages/th.json
frontend/src/messages/without-layout-th.json
```

기준 키 구조는 한국어 파일을 따릅니다.

```text
frontend/src/messages/ko.json
frontend/src/messages/without-layout-ko.json
```

초기 작업 시에는 기존 언어 파일을 복사해서 키 구조를 맞춘 뒤 값을 번역합니다. 키를 임의로 삭제하거나 이름을 바꾸지 않습니다.

### 3. Register message loaders

`frontend/src/i18n/config.ts`의 `messageLoaders`에 새 언어를 추가합니다.

```ts
th: async () => ({
  baseMessages: (await import('../messages/th.json')).default,
  withoutLayoutMessages: (await import('../messages/without-layout-th.json'))
    .default,
}),
```

### 4. Update backend choices and schema

`backend/user/models.py`:

```py
class LanguageChoice(models.TextChoices):
    KO = ("ko", "Korean")
    EN = ("en", "English")
    VI = ("vi", "Vietnamese")
    ID = ("id", "Indonesian")
    TH = ("th", "Thai")
```

`backend/user/schemas/inbound.py`:

```py
Literal[
    "ko",
    "en",
    "vi",
    "id",
    "th",
    "korean",
    "english",
    "vietnamese",
    "indonesian",
    "thai",
]
```

`backend/user/api.py`:

```py
language_map = {
    "korean": "ko",
    "english": "en",
    "vietnamese": "vi",
    "indonesian": "id",
    "thai": "th",
}
```

### 5. Add or update migration

운영 DB에 이미 `language` 필드가 없다면 `AddField` migration이 필요합니다.

운영 DB에 이미 `language` 필드가 있다면 새 필드를 추가하면 안 됩니다. 기존 field의 choices를 넓히는 `AlterField` migration으로 처리해야 합니다.

PR 전 반드시 CTO 또는 백엔드 담당자에게 현재 대상 브랜치와 운영 DB 기준 migration 방식이 맞는지 확인합니다.

### 6. Add locale-specific assets if needed

언어별 엑셀 템플릿이 필요한 경우 아래 형식을 따릅니다.

```text
frontend/public/product-excel-{locale}.xlsx
frontend/public/material-excel-{locale}.xlsx
```

그리고 다운로드 로직의 locale suffix map에 추가합니다.

```text
frontend/src/app/[locale]/(with-layout)/stock/main-title-sec.tsx
```

예:

```ts
const localeSuffixMap: Record<string, string> = {
  en: '-en',
  vi: '-vi',
  id: '-id',
  th: '-th',
};
```

엑셀 업로드 파서까지 바꾸는 작업은 언어 추가 PR과 분리하는 것을 권장합니다. 업로드 파서는 실제 데이터 입력 규칙과 백엔드 validation에 영향을 줄 수 있습니다.

## Validation Checklist

새 언어 PR을 올리기 전에 아래 명령을 실행합니다.

```bash
cd frontend
npm run i18n:validate
npm run build
```

루트에서 공백 오류를 확인합니다.

```bash
git diff --check
```

백엔드 실행 환경이 있다면 아래도 확인합니다.

```bash
cd backend
python manage.py check
python manage.py makemigrations --check --dry-run
```

Windows에서 백엔드 가상환경이 Linux형 `venv/bin` 구조인 경우 `manage.py check`가 바로 실행되지 않을 수 있습니다. 이때는 Docker 또는 팀 표준 백엔드 실행 환경에서 확인합니다.

## Manual QA Checklist

최소한 아래 화면은 직접 확인합니다.

- `/{locale}/login`
- `/{locale}/signup`
- `/{locale}/setting`
- `/{locale}/dashboard`
- `/{locale}/project/process`
- `/{locale}/quotation`
- `/{locale}/stock`

확인할 동작:

- URL 직접 접근이 되는지
- 새로고침 후 locale이 유지되는지
- 로그인 후 사용자 언어로 이동하는지
- 설정 화면에서 언어 선택/저장이 되는지
- `/v1/auth/me` 응답의 `language`가 새 코드로 내려오는지
- 백엔드가 alias를 받아도 저장용 코드로 정규화하는지
- 언어별 엑셀 템플릿 다운로드가 맞는 파일을 받는지

## Translation Quality Checklist

키 구조 검증과 번역 품질 검수는 다른 작업입니다.

`npm run i18n:validate`는 누락/여분 키만 확인합니다. 값이 실제로 자연스럽게 번역됐는지는 확인하지 않습니다.

번역 품질 검수 시 우선순위:

1. 로그인/회원가입/비밀번호 찾기
2. 설정/언어 변경
3. 프로젝트/견적서/재고/세무의 주요 버튼과 오류 메시지
4. 엑셀 템플릿의 컬럼명
5. Toast, modal, validation message

영어 원문을 그대로 유지해도 되는 기술 용어와 실제 번역이 필요한 사용자 문구를 구분해야 합니다.

## PR Scope Rule

언어 추가 PR에는 아래 변경을 포함하지 않습니다.

- 프로젝트 생성, 견적서 저장, 주문 확정 로직 수정
- 세금계산서 생성/저장 로직 수정
- 재고 업로드 파서 대규모 수정
- 회사 정보 수정 로직
- Docker, Railway, CORS, cookie 설정 변경
- Next.js 버전 변경
- `package-lock.json` 대규모 변경

위 항목은 기존 기능 회귀 가능성이 크므로 별도 PR로 분리합니다.

언어 추가 PR은 다음을 증명하는 방향으로 작게 유지합니다.

- 기존 기능 로직을 바꾸지 않았다.
- 새 locale 라우팅이 빌드된다.
- 메시지 키가 누락되지 않았다.
- 사용자 언어 저장/조회 schema가 새 언어를 허용한다.
- migration 방식이 대상 DB 상태와 맞다.

## Common Mistakes

### Missing backend alias

`UserUpdateIn`에서 alias를 허용했는데 `backend/user/api.py`의 `language_map`에 넣지 않으면, alias 문자열이 그대로 DB에 저장되거나 validation 이후 저장 단계에서 문제가 생길 수 있습니다.

### Frontend fallback hides errors

`normalizeLanguageCode(language, 'en')`처럼 fallback이 있으면 미지원 언어가 조용히 영어로 떨어질 수 있습니다. 새 언어 QA에서는 의도한 locale로 실제 이동하는지 반드시 확인합니다.

### Message keys pass but translation is incomplete

키 수가 맞아도 번역값이 영어/한국어 그대로 남아 있을 수 있습니다. PR 설명에는 "구조 반영 완료"와 "번역 품질 검수 필요"를 분리해서 적습니다.

### Migration type mismatch

운영 DB에 이미 `language` 필드가 있는데 `AddField` migration을 넣으면 배포 시 실패합니다. 대상 브랜치와 DB 상태를 기준으로 `AddField`인지 `AlterField`인지 결정해야 합니다.

## Recommended PR Description

```text
## Summary
- Add {languageName} (`{locale}`) locale to frontend routing/message loading.
- Add backend User.language support for `{locale}`.
- Add translation files and validate message key parity.

## Verification
- npm run i18n:validate
- npm run build
- git diff --check
- backend manage.py check, if environment is available

## Review Notes
- Please confirm migration strategy for the target DB.
- Translation quality review is separate from structural i18n support.
- This PR intentionally excludes unrelated feature fixes.
```
