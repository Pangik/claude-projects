// 실제 선거 통계(수업용 기본값). 출처는 화면과 README에 함께 표시합니다.
// 제9회 전국동시지방선거(2026.6.3) 선거인명부 확정 선거인수(2026.5.22 기준, 합계 44,649,908명)
// 출처: 행정안전부 보도자료 「제9회 전국동시지방선거 선거인수는 총 44,649,908명」(2026.5.23), 시·도별 수치는 중앙선거관리위원회 집계
export const ELECTORS_2026={
  seoul:8319134,busan:2857335,daegu:2049683,incheon:2663459,jngj:2747725,daejeon:1250891,ulsan:936171,sejong:309134,
  gyeonggi:11878997,gangwon:1329742,chungbuk:1396588,chungnam:1857239,jeonbuk:1509854,gyeongbuk:2202861,gyeongnam:2775745,jeju:565350
};
export const ELECTORS_TOTAL=44649908;
// 같은 선거의 시·도지사 선거 시·도별 최종 투표율(%), 중앙선거관리위원회 집계. 전국 투표율 61.0%
export const TURNOUT_2026={
  seoul:63.58,busan:62.14,daegu:64.25,incheon:58.15,jngj:60.79,daejeon:59.69,ulsan:64.08,sejong:62.50,
  gyeonggi:58.36,gangwon:64.54,chungbuk:59.63,chungnam:58.79,jeonbuk:62.70,gyeongbuk:60.77,gyeongnam:64.61,jeju:56.42
};
export const TURNOUT_2026_NATIONAL=61.0;
// 제21대 대통령선거(2025.6.3) 전국 투표율 79.4%
export const TURNOUT_PRESIDENT_2025=79.4;
export const sources={
  electors:{label:'행정안전부 보도자료(2026.5.23) · 중앙선거관리위원회',url:'https://www.korea.kr/briefing/pressReleaseView.do?newsId=156763319'},
  turnout:{label:'중앙선거관리위원회 선거통계시스템',url:'https://info.nec.go.kr/'},
  law:{label:'공직선거법(국가법령정보센터)',url:'https://www.law.go.kr/법령/공직선거법'},
  constitution:{label:'대한민국헌법(국가법령정보센터)',url:'https://www.law.go.kr/법령/대한민국헌법'},
  threshold:{label:'헌법재판소 2026. 1. 29. 2020헌마956 결정 보도(법률신문)',url:'https://www.lawtimes.co.kr/news/articleViewAmp.html?idxno=215465'}
};
// 주민등록인구(2026년 11월 말 기준), 행정안전부 주민등록 인구통계. 합계 51,064,455명
export const POPULATION_2026={
  seoul:9267084,busan:3224242,daegu:2344141,incheon:3072459,jngj:3151534,daejeon:1442945,ulsan:1085794,sejong:390734,
  gyeonggi:13784340,gangwon:1506407,chungbuk:1602023,chungnam:2140872,jeonbuk:1713970,gyeongbuk:2488283,gyeongnam:3187820,jeju:661807
};
export const POPULATION_TOTAL=51064455;
export const POPULATION_MONTH='2026년 11월 말';
sources.population={label:'행정안전부 주민등록 인구통계',url:'https://jumin.mois.go.kr/statMonth.do'};
