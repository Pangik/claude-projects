# 실시간 코드 보드

학생이 쓰는 프롬프트·코드를 교사가 실시간으로 보고, 바로 답변하거나 전체에 공유하는 수업용 웹앱.

- 학생: `student.html` (방 코드 + 반·번호/별명, 로그인 없음 · Firebase 익명 인증)
- 교사: `teacher.html` (Google 로그인 → 방 만들기 → 대시보드)
- 저장소: Firebase Realtime Database (`js/config.js`), 보안 규칙: `database.rules.json`
- `js/firebase.js`는 firebase@13.5.0(app/auth/database)을 esbuild로 묶은 파일

## 로컬 시험
Firebase 에뮬레이터(auth 9099, database 9000, 프로젝트 `demo-board`)를 켜고 주소 뒤에 `?emu=1`을 붙입니다.
