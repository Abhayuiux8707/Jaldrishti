"""Explainable duplicate detection for reviewers.

Small TF-IDF text similarity plus distance, time and category agreement. It only *suggests* possible duplicates
with the reasons shown; a reviewer decides. No model is trained on personal data and nothing is hidden from the user.
"""
import math
import re
from collections import Counter

_WORD = re.compile(r"[a-z\u0900-\u097f]{3,}")
_STOP = {"the", "and", "near", "with", "from", "this", "that", "there", "have", "has", "was", "are", "very", "our", "some", "into", "over"}


def tokens(text: str) -> list[str]:
    return [w for w in _WORD.findall((text or "").lower()) if w not in _STOP]


def tfidf_cosine(a: str, b: str, corpus: list[str]) -> float:
    docs = [set(tokens(t)) for t in corpus] or [set()]
    def vec(text):
        tf = Counter(tokens(text))
        return {w: c * math.log((1 + len(docs)) / (1 + sum(w in d for d in docs))) + 1 for w, c in tf.items()}
    va, vb = vec(a), vec(b)
    dot = sum(va[w] * vb.get(w, 0) for w in va)
    na, nb = math.sqrt(sum(v * v for v in va.values())), math.sqrt(sum(v * v for v in vb.values()))
    return dot / (na * nb) if na and nb else 0.0


def similar(report, candidates, distance_km, created_at):
    """Return candidates scored 0-1 with human-readable reasons, best first."""
    corpus = [f"{c.title} {c.description}" for c in candidates] + [f"{report.title} {report.description}"]
    out = []
    for c in candidates:
        text = tfidf_cosine(f"{report.title} {report.description}", f"{c.title} {c.description}", corpus)
        dist = distance_km(c)
        hours = abs((created_at(report) - created_at(c)).total_seconds()) / 3600
        near = max(0.0, 1 - dist / 10) if dist is not None else (0.4 if c.district and c.district == report.district else 0.0)
        recent = max(0.0, 1 - hours / 72)
        same = 1.0 if c.category == report.category else 0.0
        score = 0.4 * text + 0.3 * near + 0.15 * recent + 0.15 * same
        if score < 0.35:
            continue
        reasons = []
        if same: reasons.append("same hazard type")
        if dist is not None and dist <= 10: reasons.append(f"{dist:.1f} km apart")
        elif near: reasons.append("same district")
        if hours <= 72: reasons.append(f"{hours:.0f} h apart")
        if text >= 0.2: reasons.append(f"similar wording ({round(text * 100)}%)")
        out.append({"id": str(c.id), "report_number": c.report_number, "category": c.category, "verification_state": c.verification_state,
                    "score": round(score, 2), "reasons": reasons, "description": (c.description or "")[:140]})
    return sorted(out, key=lambda r: r["score"], reverse=True)[:5]
