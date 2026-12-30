# KDDN 브라우저용 소스

KDDN(Day of Defeat: Source 이용자 커뮤니티) 웹사이트가 브라우저로 보내는 JavaScript, CSS, 화면 템플릿(Thymeleaf)입니다.
게시글 편집기로 CKEditor 5를 GPL 조건으로 사용하므로, 이 코드를 **GNU GPL 2.0 이상(GPL-2.0-or-later)** 으로 공개합니다. 라이선스 전문은 `LICENSE`를 보세요.

## 구성

| 경로 | 내용 |
| --- | --- |
| `static/js/` | 편집기 설정(`post-editor.js`), 수식 표시, 이미지 업로드 등 화면 스크립트 |
| `static/css/` | 사이트 스타일 |
| `templates/` | 서버가 HTML로 바꿔 보내는 화면 템플릿 |
| `package.json` | 사용하는 브라우저 라이브러리와 정확한 버전 |

## 함께 쓰는 라이브러리 (수정 없이 사용)

- CKEditor 5 49.2.0 — GPL-2.0-or-later. npm 패키지 `ckeditor5@49.2.0`의 `dist/browser` 빌드를 그대로 씁니다. 원본 소스: https://github.com/ckeditor/ckeditor5/tree/v49.2.0
- KaTeX 0.17.0 — MIT. npm 패키지 `katex@0.17.0`. 원본 소스: https://github.com/KaTeX/KaTeX

## 포함하지 않은 것

- 서버 프로그램(Java). 이용자에게 배포되지 않습니다.
- 관리자·운영진·개발용 화면, 아직 이용자에게 열지 않은 화면, 약관·개인정보 처리방침 등 운영 문서, 이미지와 다른 회사의 상표.
- 첫 화면의 배너 그림(회원이 만든 게임의 GIF와 정지 그림, 오픈채팅 그림). 코드와 별개인 그림이라 넣지 않았습니다. 아래의 예시 값을 빼면 화면 템플릿과 CSS는 운영 중인 것과 같으며, `static/images/banners/`에 같은 이름의 그림을 두면 표시됩니다.
- 외부 링크 주소와 회원 별명. 화면 템플릿에는 예시 값(`https://example.com/...`, 별명)으로 바꿔 넣었습니다.
- 운영 설정과 인증 정보.

## 보안 문제 제보

취약점을 발견하면 공개 이슈 대신 webmaster@kddn.net 으로 알려 주세요.
