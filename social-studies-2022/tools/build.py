import json, sys, os, re
sys.path.insert(0, os.path.dirname(__file__))
from meta import META
raw = sys.argv[1]; tpl = sys.argv[2]; out = sys.argv[3]
EVAL = {"공통":"성취도(A~E) + 5등급 상대평가 병기","일반 선택":"성취도(A~E) + 5등급 상대평가 병기",
        "진로 선택":"성취도(A~E) + 5등급 상대평가 병기","융합 선택":"성취도(A~E)만 산출 (석차 등급 없음)"}
# 융합 선택 과목이 섞는 영역 (성취기준 내용을 보고 정함)
BLEND = {"travel":["지리","역사"],"modernworld":["역사","일반사회"],"socialissues":["일반사회","윤리"],
         "finance":["일반사회","윤리"],"climate":["지리","일반사회","윤리"],"ethicsissues":["윤리","일반사회"]}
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
                         evaluation=EVAL[typ], summary=summary, units=units, blend=BLEND.get(sid,[area])))
html = open(tpl, encoding="utf-8").read().replace("/*__DATA__*/[]", json.dumps(subjects, ensure_ascii=False))
open(out, "w", encoding="utf-8").write(html)
print(len(subjects), "subjects,", sum(len(u["standards"]) for s in subjects for u in s["units"]), "standards")
