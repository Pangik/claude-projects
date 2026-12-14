import json, sys, os, re
sys.path.insert(0, os.path.dirname(__file__))
from meta import META
from guide import GUIDE, MAJORS
from collections import Counter
from links import TERMS, find
raw = sys.argv[1]; tpl = sys.argv[2]; out = sys.argv[3]
EVAL = {"공통":"성취도(A~E) + 5등급 상대평가 병기","일반 선택":"성취도(A~E) + 5등급 상대평가 병기",
        "진로 선택":"성취도(A~E) + 5등급 상대평가 병기","융합 선택":"성취도(A~E)만 산출 (석차 등급 없음)"}
# 융합 선택 과목이 섞는 영역 (성취기준 내용을 보고 정함)
BLEND = {"climate":["지리","일반사회","윤리"]}
CSAT = {"integrated1":"수능 사회탐구 출제 범위 (2028학년도~)","integrated2":"수능 사회탐구 출제 범위 (2028학년도~)",
        "korhist1":"수능 한국사(필수) 출제 범위","korhist2":"수능 한국사(필수) 출제 범위"}
subjects = []
for sid, name, typ, area, credits, f, summary in META:
    d = json.load(open(os.path.join(raw, f + ".json"), encoding="utf-8"))
    units = []
    for i, u in enumerate(d["units"], 1):
        title = u.split(") ", 1)[1]
        stds = []
        for s in d["std"]:
            code, text = s[1:].split("] ", 1)
            if int(re.search(r"(\d{2})-\d{2}$", code).group(1)) == i:
                stds.append({"code": code, "text": text})
        assert stds, (name, u)
        units.append({"title": title, "standards": stds})
    assert sum(len(u["standards"]) for u in units) == len(d["std"]), name
    subjects.append(dict(id=sid, name=name, type=typ, area=area, credits=credits,
                         evaluation=EVAL[typ], summary=summary, units=units, blend=BLEND.get(sid,[area]),
                         csat=CSAT.get(sid,"수능 출제 과목 아님 (내신 반영)")))
    g = GUIDE[sid]
    assert len(g["units"]) == len(units), name
    for u, (q, c, a) in zip(units, g["units"]):
        u["q"], u["concepts"], u["acts"] = q, c, a
    s = subjects[-1]
    for k in ("line","kw","deep","rec","page"):
        s[k] = g.get(k)
# 안내서 '계열별 학과 안내'에서 이 과목을 관련 과목으로 든 학과
NAME2ID = {s["name"]: s["id"] for s in subjects}
for s in subjects:
    s["majors"] = [[dept, f] for dept, (f, subs) in MAJORS.items() if s["name"] in subs]
    co = Counter(o for dept, (f, subs) in MAJORS.items() if s["name"] in subs for o in subs if o != s["name"])
    s["related"] = [[NAME2ID[o], n] for o, n in co.most_common(4)]
# 공통 과목 ↔ 선택 과목 연계: 공통 과목 성취기준의 핵심어가 선택 과목 성취기준에 나오는 곳
# 연계 유형 (기계적 기준, 페이지에 설명함)
#  심화: 그 핵심어가 선택 과목 단원명에 나오거나, 그 단원의 성취기준 2개 이상에 나옴
#  반복: 위가 아니고, 두 성취기준 문장의 글자 겹침(2글자 단위 자카드 유사도)이 0.15 이상
#  확장: 그 밖의 경우 (같은 개념을 성취기준 1개에서 새 맥락으로 다룸)
ORDER = {"일반 선택": 0, "진로 선택": 1, "융합 선택": 2}
def _bg(t):
    t = re.sub(r"[^가-힣]", "", t); return {t[i:i+2] for i in range(len(t)-1)}
def _sim(a, b):
    a, b = _bg(a), _bg(b); return len(a & b) / len(a | b)
electives = [s for s in subjects if s["type"] != "공통"]
commons = [s for s in subjects if s["type"] == "공통"]
for e in electives:
    for eu in e["units"]:
        eu["from"] = []
for c in commons:
    for u in c["units"]:
        links = []
        for e in electives:
            for eu in e["units"]:
                terms, codes, ccodes, best = [], [], [], 0
                for st in u["standards"]:
                    for t in TERMS[st["code"]]:
                        for es in eu["standards"]:
                            if find(t, es["text"]):
                                if t not in terms: terms.append(t)
                                if es["code"] not in codes: codes.append(es["code"])
                                if st["code"] not in ccodes: ccodes.append(st["code"])
                                best = max(best, _sim(st["text"], es["text"]))
                if not terms:
                    continue
                if any(t.replace(" ", "") in eu["title"].replace(" ", "") for t in terms) or len(codes) >= 2:
                    kind = "심화"
                elif best >= 0.15:
                    kind = "반복"
                else:
                    kind = "확장"
                links.append([e["id"], eu["title"], terms, codes, kind])
                eu["from"].append([c["id"], u["title"], terms, ccodes, codes, kind])
        u["links"] = sorted(links, key=lambda x: (ORDER[next(s["type"] for s in electives if s["id"] == x[0])], -len(x[3])))
        u["terms"] = sorted({t for st in u["standards"] for t in TERMS[st["code"]]})
from collections import Counter as _C
print("연계 유형:", _C(l[4] for c in commons for u in c["units"] for l in u["links"]))
html = open(tpl, encoding="utf-8").read().replace("/*__DATA__*/[]", json.dumps(subjects, ensure_ascii=False))
open(out, "w", encoding="utf-8").write(html)
print(len(subjects), "subjects,", sum(len(u["standards"]) for s in subjects for u in s["units"]), "standards")
