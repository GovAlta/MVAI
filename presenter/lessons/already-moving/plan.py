"""Where the presenter is on screen (everything else is full-frame clips or diagrams with her voice over)."""


def segments(cue, PS, T):
    return [(0.0, PS[1]), (PS[3], PS[4]), (PS[4], cue(5, "handful") - 0.35), (cue(6, "Then") - 0.15, PS[6]), (PS[8], PS[9]),
            (cue(10, "third") - 0.3, PS[10]), (PS[10], PS[11]), (PS[11], cue(12, "one") - 0.35), (cue(12, "Each") - 0.15, PS[12]), (PS[15], T["duration"])]
