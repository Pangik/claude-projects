# 고등학교 사회 교과 과목 안내 (2022 개정 교육과정)

2022 개정 교육과정 고등학교 사회(역사/도덕 포함) 교과군 23개 과목(사회과 19 + 도덕과 윤리 4)의
과목 유형, 기본 학점, 평가 방식, 단원과 성취기준을 보여 주는 정적 웹페이지입니다.

- `index.html` — 완성된 페이지(데이터 내장, 서버 불필요). GitHub Pages로 바로 배포됩니다.
- `data/*.json` — 과목별 단원·성취기준 원자료
- `tools/` — 페이지 생성 스크립트 (`meta.py`에 과목 정보, `template.html`이 화면)

페이지를 다시 만들려면 저장소 루트에서:

```
python3 social-studies-2022/tools/build.py social-studies-2022/data social-studies-2022/tools/template.html social-studies-2022/index.html
```
