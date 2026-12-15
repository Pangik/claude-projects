# 실시간 토론 보드

사회 쟁점에 대해 학생이 입장(찬반·다중 선택·5단계 척도)과 근거를 올리고, 서로의 근거에 공감·댓글·답글을 다는 수업용 웹앱.

- 학생: `student.html` (방 코드 + 실명, 교사가 켜면 학번 · Firebase 익명 인증)
- 교사: `teacher.html` (Google 로그인 → 방 → 쟁점 여러 개 → 단계 진행: 입장·근거 받기 → 근거 공개·토론 → 다시 입장 → 결과 공개)
- 발표 모드(이름 익명), 결과 CSV 내려받기
- 저장소: 실시간 코드 보드와 같은 Firebase 프로젝트(`coding-e1e94`)의 `debates/` 경로
- 보안 규칙: `database.rules.json` = 코드 보드 규칙 + `debates` 규칙을 합친 전체 규칙
- `js/firebase.js`, `js/qr.js`는 `live-code-board`와 같은 파일

## 로컬 시험
Firebase 에뮬레이터(auth 9099, database 9000, 프로젝트 `demo-board`)를 켜고 주소 뒤에 `?emu=1`을 붙입니다.
