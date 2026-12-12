"""MVAI: a presenter lesson's optional settings (spec fields), with today's behaviour as every default (2026-11-19).

  gate_mode          "strict" (default): a piece passes only on a take that passes every gate; after its last take the best one is
                     used and the piece is listed in needs_review. "review": after the last take, two kinds of near miss go through
                     with a flag, listed in the result with their numbers and time range for a person to check:
                       auto_fixed_edge       only the frame-edge gate failed, with at most auto_fix_edge_px (60 unless set) of edge in
                                             view: the clip is scaled up about the face (at most EDGE_ZOOM_MAX) until the edge is out of
                                             frame, and the edge and framing are checked again on the scaled clip
                       needs_review_lipsync  only lip-sync confidence failed, at REVIEW_CONF or more (everything else passed, offset in limits)
                     A take whose audio match or audio offset fails is NEVER let through: the video model voiced the line again.
  auto_fix_edge_px   0 (default: off in strict mode). The edge repair above, for every take as it is gated, in either mode.
  pose_continuity    "starter" (default): every take starts from the presenter's starter picture. "previous": the first takes of a
                     piece start from the frame the previous piece's chosen take shows at the cut (the raw take frame, before
                     re-framing, so the model gets the presenter's own picture and no repeated edge rows); from take
                     CONTINUITY_TAKES + 1 on, and for a first piece, the starter. Pieces of one presenter are then made in order.
  seam               thresholds of the seam check, {"tilt_deg": 5, "scale_pct": 5, "shift_px": 30} (any of them).
  seam_check         "report" (default): takes are chosen among those that passed by their pose against the neighbours, and every
                     seam is reported; no take is generated for a seam. "retake": a seam that fails gets another take for the piece
                     that drifted more, while it has takes left, then the seams are checked again.
  max_piece_seconds  unset (default 7.5 s, sentences merged up to it, a sentence never cut). Set: pieces up to this length, and a
                     sentence longer than it is cut at its longest pause (a comma or clause break with at least SPLIT_PAUSE s of silence, so the dissolve falls in silence; a sentence with no such pause stays whole and is listed in the plan).
  join_short_sentences  true (default). false: one sentence, one piece.
  max_takes          4 (default): takes per piece in a paid run.
  language           "en" (default) or "fr": the language of the narration. French is timed with the multilingual Whisper model; every
                     presenter of the lesson must speak it (presenter.json "language", English when unset).
"""
GATE_MODES = ("strict", "review")
LANGUAGES = ("en", "fr")
EDGE_ZOOM_MAX = 1.05
REVIEW_CONF = 2.5
REVIEW_EDGE_PX = 60
CONTINUITY_TAKES = 2
SPLIT_PAUSE = 0.3   # s of silence at a cut inside a sentence: the 0.3 s dissolve falls in it


def opts(cfg):
    g = cfg.get("gate_mode", "strict")
    if g not in GATE_MODES: raise SystemExit(f'gate_mode "{g}": one of {", ".join(GATE_MODES)}')
    pc = cfg.get("pose_continuity", "starter")
    if pc not in ("starter", "previous"): raise SystemExit(f'pose_continuity "{pc}": "starter" or "previous"')
    sc = cfg.get("seam_check", "report")
    if sc not in ("report", "retake"): raise SystemExit(f'seam_check "{sc}": "report" or "retake"')
    fix = cfg.get("auto_fix_edge_px")
    fix = float(fix) if fix is not None else (REVIEW_EDGE_PX if g == "review" else 0.0)
    if not 0 <= fix <= 150: raise SystemExit("auto_fix_edge_px: 0 to 150")
    mp = cfg.get("max_piece_seconds")
    if mp is not None and not 2.0 <= float(mp) <= 13.0: raise SystemExit("max_piece_seconds: 2 to 13 (the video model makes at most 15 s, a piece is generated 1.7 s longer)")
    lang = cfg.get("language", "en")
    if lang not in LANGUAGES: raise SystemExit(f'language "{lang}": one of {", ".join(LANGUAGES)}')
    mt = int(cfg.get("max_takes", 4))
    if not 1 <= mt <= 8: raise SystemExit("max_takes: 1 to 8")
    return {"gate_mode": g, "auto_fix_edge_px": fix, "auto_fix_edge_px_set": bool(cfg.get("auto_fix_edge_px")), "pose_continuity": pc, "seam": dict(cfg.get("seam") or {}), "seam_check": sc,
            "max_piece_seconds": float(mp) if mp is not None else None, "join_short_sentences": bool(cfg.get("join_short_sentences", True)), "max_takes": mt, "language": lang}
