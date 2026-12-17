import json
import re
from pathlib import Path
import openpyxl

RIO_EXCEL_PATH = Path(
    r"C:\Users\fabio\.gemini\antigravity\brain\30fa1da2-35e5-415f-8c10-da160d71ab29\.user_uploaded\media_1797522511492_939a645e.xlsx"
)
CURITIBA_EXCEL_PATH = Path(
    r"C:\Users\fabio\.gemini\antigravity\brain\30fa1da2-35e5-415f-8c10-da160d71ab29\.user_uploaded\media_1797526367561_348f79e5.xlsx"
)
OUTPUT_PATH = Path(__file__).resolve().parent.parent / "src" / "data" / "pautas_data.json"

FIELD_CONFIG = [
    ("POSTURA E MOTRICIDADE GROSSA", "postura", "Postura e Motricidade Grossa", "P"),
    ("LINGUAGEM", "linguagem", "Linguagem", "L"),
    ("COORDENAÇÃO VISOMOTORA", "visomotora", "Coordenação Visomotora", "CV"),
    ("COMPORTAMENTO LÚDICO SOCIAL", "ludico_social", "Comportamento Lúdico Social", "CL"),
]

EXPECTED_COUNTS = {
    "Kinder IV": {"postura": 5, "linguagem": 6, "visomotora": 7, "ludico_social": 10},
    "Kinder V": {"postura": 7, "linguagem": 11, "visomotora": 9, "ludico_social": 7},
}

RIO_SHEETS = [
    ("K4A", "K4A", "Kinder IV"),
    ("K4B", "K4B", "Kinder IV"),
    ("K5A", "K5A", "Kinder V"),
    ("K5B", "K5B", "Kinder V"),
]

CURITIBA_SHEETS = [
    ("K4AM ", "K4AM", "Kinder IV"),
    ("K4BM", "K4BM", "Kinder IV"),
    ("K4ATT", "K4ATT", "Kinder IV"),
    ("K5A ", "K5A", "Kinder V"),
    ("K5B ", "K5B", "Kinder V"),
    ("K5C ", "K5C", "Kinder V"),
]


def clean_text(val) -> str:
    if val is None:
        return ""
    return re.sub(r"\s+", " ", str(val)).strip()


def parse_age(val):
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        return int(val)
    text = clean_text(val)
    m = re.match(r"^(\d+)", text)
    return int(m.group(1)) if m else None


def match_field(header_text: str):
    norm = clean_text(header_text).upper()
    for raw_name, key, label, prefix in FIELD_CONFIG:
        if raw_name in norm:
            return key, label, prefix
    return None


def make_class_key(unidade: str, turma: str) -> str:
    return f"{unidade}::{turma}"


def make_unidade_slug(unidade: str) -> str:
    return "rj" if unidade == "Rio de Janeiro" else "cwb"


def parse_sheet(ws, turma: str, segmento: str, unidade: str) -> dict:
    # 1. Locate ALUNO, IDADE and the 4 field start columns in Row 7
    aluno_col = 1
    idade_col = 3
    field_starts = []
    for col_idx in range(1, ws.max_column + 1):
        val = clean_text(ws.cell(row=7, column=col_idx).value)
        upper = val.upper()
        if upper == "ALUNO":
            aluno_col = col_idx
        elif upper == "IDADE":
            idade_col = col_idx
        matched = match_field(val)
        if matched:
            f_key, f_label, f_prefix = matched
            field_starts.append((col_idx, f_key, f_label, f_prefix))

    if len(field_starts) != 4:
        raise ValueError(
            f"Expected 4 fields in row 7 of {unidade}/{turma}, found {len(field_starts)}: {field_starts}"
        )

    # Sort by column index to determine each field's column span
    field_starts.sort(key=lambda x: x[0])
    field_spans = []
    for idx, (start_col, f_key, f_label, f_prefix) in enumerate(field_starts):
        end_col = field_starts[idx + 1][0] - 1 if idx + 1 < len(field_starts) else ws.max_column
        field_spans.append((start_col, end_col, f_key, f_label, f_prefix))

    # 2. Map skill columns (row 8) and extract comments
    skills = []
    for start_col, end_col, f_key, f_label, f_prefix in field_spans:
        expected_n = EXPECTED_COUNTS[segmento][f_key]

        # Special fix for Curitiba K4ATT Linguagem:
        # Row 8 has 1, 2, 3, 4, None, 5, 6, 6 across I..P, while actual S/N data is in I, K, L, M, N, O
        # (J and the duplicate 6 in P are completely empty).
        if unidade == "Curitiba" and turma == "K4ATT" and f_key == "linguagem":
            data_cols = []
            numbered_headers = []
            for col_idx in range(start_col, end_col + 1):
                c8 = ws.cell(row=8, column=col_idx)
                has_data = any(
                    clean_text(ws.cell(row=r, column=col_idx).value).upper() in ("S", "N")
                    for r in range(9, ws.max_row + 1)
                )
                if has_data:
                    data_cols.append(col_idx)
                if isinstance(c8.value, (int, float)) and not isinstance(c8.value, bool):
                    num = int(c8.value)
                    # Keep first occurrence of each number 1..expected_n
                    if not any(h[0] == num for h in numbered_headers):
                        desc = clean_text(c8.comment.text) if c8.comment else ""
                        numbered_headers.append((num, col_idx, desc))

            if len(data_cols) != expected_n or len(numbered_headers) != expected_n:
                raise ValueError(
                    f"K4ATT Linguagem mismatch: data_cols={len(data_cols)}, headers={len(numbered_headers)}"
                )

            for idx_item in range(expected_n):
                num, hdr_col, desc = numbered_headers[idx_item]
                data_col = data_cols[idx_item]
                col_letter = openpyxl.utils.get_column_letter(data_col)
                hdr_letter = openpyxl.utils.get_column_letter(hdr_col)
                skills.append(
                    {
                        "code": f"{f_prefix}{num}",
                        "number": num,
                        "fieldKey": f_key,
                        "fieldLabel": f_label,
                        "colIndex": data_col,
                        "headerCell": f"{hdr_letter}8",
                        "dataCol": col_letter,
                        "description": desc,
                    }
                )
            continue

        field_skills = []
        for col_idx in range(start_col, end_col + 1):
            c8 = ws.cell(row=8, column=col_idx)
            if isinstance(c8.value, (int, float)) and not isinstance(c8.value, bool):
                num = int(c8.value)
                col_letter = openpyxl.utils.get_column_letter(col_idx)
                desc = clean_text(c8.comment.text) if c8.comment else ""
                field_skills.append(
                    {
                        "code": f"{f_prefix}{num}",
                        "number": num,
                        "fieldKey": f_key,
                        "fieldLabel": f_label,
                        "colIndex": col_idx,
                        "headerCell": f"{col_letter}8",
                        "description": desc,
                    }
                )

        if len(field_skills) != expected_n:
            raise ValueError(
                f"Expected {expected_n} skills for {unidade}/{turma}/{f_key}, found {len(field_skills)}"
            )
        skills.extend(field_skills)

    class_key = make_class_key(unidade, turma)
    u_slug = make_unidade_slug(unidade)

    # 3. Parse student rows (row 9 onwards)
    evaluated_students = []
    pending_students = []

    for row_idx in range(9, ws.max_row + 1):
        name = clean_text(ws.cell(row=row_idx, column=aluno_col).value)
        if not name:
            # Ignore stray/draft rows without a student name
            continue

        age = parse_age(ws.cell(row=row_idx, column=idade_col).value)

        responses = {}
        has_any_response = False
        for s in skills:
            raw_val = clean_text(ws.cell(row=row_idx, column=s["colIndex"]).value).upper()
            if raw_val in ("S", "N"):
                responses[s["code"]] = raw_val
                has_any_response = True
            else:
                responses[s["code"]] = None

        if not has_any_response:
            pending_students.append(
                {
                    "id": f"{u_slug}-{turma}-{row_idx}",
                    "name": name,
                    "unidade": unidade,
                    "turma": turma,
                    "turmaKey": class_key,
                    "segmento": segmento,
                    "age": age,
                    "status": "pending",
                }
            )
            continue

        field_stats = {}
        total_s = 0
        total_answered = 0
        for _, f_key, f_label, _ in FIELD_CONFIG:
            f_skills = [s for s in skills if s["fieldKey"] == f_key]
            f_answered = [responses[s["code"]] for s in f_skills if responses[s["code"]] in ("S", "N")]
            f_s = sum(1 for v in f_answered if v == "S")
            f_tot = len(f_answered)
            pct = round((f_s / f_tot) * 100, 2) if f_tot > 0 else None
            field_stats[f_key] = {
                "achieved": f_s,
                "total": f_tot,
                "pct": pct,
            }
            total_s += f_s
            total_answered += f_tot

        overall_pct = round((total_s / total_answered) * 100, 2) if total_answered > 0 else 0.0

        evaluated_students.append(
            {
                "id": f"{u_slug}-{turma}-{row_idx}",
                "name": name,
                "unidade": unidade,
                "turma": turma,
                "turmaKey": class_key,
                "segmento": segmento,
                "age": age,
                "status": "evaluated",
                "overallPct": overall_pct,
                "totalAchieved": total_s,
                "totalAnswered": total_answered,
                "fields": field_stats,
                "responses": responses,
            }
        )

    # 4. Class-level field averages (mean of students who have >=1 response in that field)
    class_field_avgs = {}
    for _, f_key, _, _ in FIELD_CONFIG:
        valid_pcts = [
            st["fields"][f_key]["pct"]
            for st in evaluated_students
            if st["fields"][f_key]["pct"] is not None
        ]
        class_field_avgs[f_key] = (
            round(sum(valid_pcts) / len(valid_pcts), 2) if valid_pcts else 0.0
        )

    class_overall_avg = (
        round(sum(st["overallPct"] for st in evaluated_students) / len(evaluated_students), 2)
        if evaluated_students
        else 0.0
    )

    # 5. Skill-level achievement rates (% of students with 'S' among answered)
    skill_stats = []
    for s in skills:
        code = s["code"]
        answered_vals = [
            st["responses"][code]
            for st in evaluated_students
            if st["responses"].get(code) in ("S", "N")
        ]
        s_count = sum(1 for v in answered_vals if v == "S")
        n_count = sum(1 for v in answered_vals if v == "N")
        tot_resp = len(answered_vals)
        pct = round((s_count / tot_resp) * 100, 2) if tot_resp > 0 else 0.0
        skill_stats.append(
            {
                "code": code,
                "number": s["number"],
                "fieldKey": s["fieldKey"],
                "fieldLabel": s["fieldLabel"],
                "description": s["description"],
                "headerCell": s["headerCell"],
                "achievedCount": s_count,
                "notAchievedCount": n_count,
                "totalResponses": tot_resp,
                "pct": pct,
            }
        )

    # 6. Age distribution
    age_dist = {}
    for st in evaluated_students:
        age_key = str(st["age"]) if st["age"] is not None else "N/I"
        age_dist[age_key] = age_dist.get(age_key, 0) + 1

    return {
        "key": class_key,
        "unidade": unidade,
        "turma": turma,
        "segmento": segmento,
        "evaluatedCount": len(evaluated_students),
        "pendingCount": len(pending_students),
        "overallAvg": class_overall_avg,
        "fieldAvgs": class_field_avgs,
        "ageDistribution": dict(sorted(age_dist.items())),
        "skills": skill_stats,
        "students": evaluated_students,
        "pendingStudents": pending_students,
    }


def compute_group_summary(students_list, pending_list):
    field_avgs = {}
    for _, f_key, _, _ in FIELD_CONFIG:
        valid_pcts = [
            st["fields"][f_key]["pct"]
            for st in students_list
            if st["fields"][f_key]["pct"] is not None
        ]
        field_avgs[f_key] = round(sum(valid_pcts) / len(valid_pcts), 2) if valid_pcts else 0.0
    overall = (
        round(sum(st["overallPct"] for st in students_list) / len(students_list), 2)
        if students_list
        else 0.0
    )
    return {
        "evaluatedCount": len(students_list),
        "pendingCount": len(pending_list),
        "overallAvg": overall,
        "fieldAvgs": field_avgs,
    }


def main():
    if not RIO_EXCEL_PATH.exists():
        raise FileNotFoundError(f"Rio Excel file not found at {RIO_EXCEL_PATH}")
    if not CURITIBA_EXCEL_PATH.exists():
        raise FileNotFoundError(f"Curitiba Excel file not found at {CURITIBA_EXCEL_PATH}")

    wb_rio = openpyxl.load_workbook(RIO_EXCEL_PATH, data_only=True)
    wb_cwb = openpyxl.load_workbook(CURITIBA_EXCEL_PATH, data_only=True)

    classes_data = {}
    ordered_keys = []

    for sheet_name, turma, segmento in RIO_SHEETS:
        if sheet_name not in wb_rio.sheetnames:
            raise ValueError(f"Rio sheet '{sheet_name}' not found")
        parsed = parse_sheet(wb_rio[sheet_name], turma, segmento, "Rio de Janeiro")
        classes_data[parsed["key"]] = parsed
        ordered_keys.append(parsed["key"])

    for sheet_name, turma, segmento in CURITIBA_SHEETS:
        if sheet_name not in wb_cwb.sheetnames:
            raise ValueError(f"Curitiba sheet '{sheet_name}' not found")
        parsed = parse_sheet(wb_cwb[sheet_name], turma, segmento, "Curitiba")
        classes_data[parsed["key"]] = parsed
        ordered_keys.append(parsed["key"])

    all_students = []
    all_pending = []
    for k in ordered_keys:
        all_students.extend(classes_data[k]["students"])
        all_pending.extend(classes_data[k]["pendingStudents"])

    segments = {}
    for seg_name in ["Kinder IV", "Kinder V"]:
        seg_students = [s for s in all_students if s["segmento"] == seg_name]
        seg_pending = [s for s in all_pending if s["segmento"] == seg_name]
        segments[seg_name] = {"segmento": seg_name, **compute_group_summary(seg_students, seg_pending)}

    by_unidade = {}
    for u_name in ["Rio de Janeiro", "Curitiba"]:
        u_students = [s for s in all_students if s["unidade"] == u_name]
        u_pending = [s for s in all_pending if s["unidade"] == u_name]
        by_unidade[u_name] = {"unidade": u_name, **compute_group_summary(u_students, u_pending)}

    output = {
        "metadata": {
            "instrumento": "Pautas Maturativas",
            "unidades": ["Curitiba", "Rio de Janeiro"],
            "rede": "Rede Semper Altius / Colégio Everest",
            "fields": [
                {"key": key, "label": label, "prefix": prefix}
                for _, key, label, prefix in FIELD_CONFIG
            ],
        },
        "summary": compute_group_summary(all_students, all_pending),
        "byUnidade": by_unidade,
        "segments": segments,
        "classes": {
            k: {
                "key": v["key"],
                "unidade": v["unidade"],
                "turma": v["turma"],
                "segmento": v["segmento"],
                "evaluatedCount": v["evaluatedCount"],
                "pendingCount": v["pendingCount"],
                "overallAvg": v["overallAvg"],
                "fieldAvgs": v["fieldAvgs"],
                "ageDistribution": v["ageDistribution"],
                "skills": v["skills"],
            }
            for k, v in classes_data.items()
        },
        "students": all_students,
        "pendingStudents": all_pending,
    }

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

    print("=" * 84)
    print("RESUMO DE VALIDAÇÃO — PAUTAS MATURATIVAS UNIFICADO (CURITIBA + RIO DE JANEIRO)")
    print("=" * 84)
    print(f"Arquivo gerado: {OUTPUT_PATH}")
    for u_name in ["Curitiba", "Rio de Janeiro"]:
        us = by_unidade[u_name]
        print(
            f"\n[{u_name}] Total: {us['evaluatedCount']} válidos | {us['pendingCount']} pendentes | "
            f"Média Geral: {us['overallAvg']:.1f}%"
        )
        print("-" * 84)
        for k in ordered_keys:
            c = classes_data[k]
            if c["unidade"] != u_name:
                continue
            fa = c["fieldAvgs"]
            print(
                f"  {c['turma']:6s} ({c['segmento']:9s}): {c['evaluatedCount']:2d} válidos, {c['pendingCount']} pend. | "
                f"Geral: {c['overallAvg']:5.1f}% | "
                f"Postura: {fa['postura']:5.1f}% | "
                f"Ling: {fa['linguagem']:5.1f}% | "
                f"Viso: {fa['visomotora']:5.1f}% | "
                f"Lúdico: {fa['ludico_social']:5.1f}%"
            )
    print("\n" + "-" * 84)
    print("VERIFICAÇÃO DE CASOS ESPECIAIS (CURITIBA):")
    k4att_skills = classes_data["Curitiba::K4ATT"]["skills"]
    k4att_ling = [s for s in k4att_skills if s["fieldKey"] == "linguagem"]
    print(
        "  K4ATT Linguagem (6 itens):",
        [(s["code"], s.get("dataCol"), s["headerCell"], s["totalResponses"], s["pct"]) for s in k4att_ling],
    )
    k5b_cwb = classes_data["Curitiba::K5B"]
    print(f"  K5B Curitiba ({k5b_cwb['evaluatedCount']} alunos) — últimos 5 alunos (parciais):")
    for st in k5b_cwb["students"][-5:]:
        print(
            f"    - {st['name']} (resp={st['totalAnswered']}/34, geral={st['overallPct']}%): "
            + ", ".join(f"{k}={v['achieved']}/{v['total']} ({v['pct']}%)" for k, v in st["fields"].items())
        )
    k5c_cwb = classes_data["Curitiba::K5C"]
    julen = [st for st in k5c_cwb["students"] if "Julen" in st["name"]]
    if julen:
        st = julen[0]
        print(
            f"  K5C Julen (resp={st['totalAnswered']}/34, geral={st['overallPct']}%): "
            + ", ".join(f"{k}={v['achieved']}/{v['total']} ({v['pct']}%)" for k, v in st["fields"].items())
        )
    k4bm_cwb = classes_data["Curitiba::K4BM"]
    lara = [st for st in k4bm_cwb["students"] if "Lara" in st["name"]]
    if lara:
        st = lara[0]
        print(
            f"  K4BM Lara (resp={st['totalAnswered']}/28, geral={st['overallPct']}%): "
            + ", ".join(f"{k}={v['achieved']}/{v['total']} ({v['pct']}%)" for k, v in st["fields"].items())
        )
    print("=" * 84)


if __name__ == "__main__":
    main()
