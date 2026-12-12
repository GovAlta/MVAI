"""Two-presenter test: one panel per speaker; the panel sits on the side away from the speaker."""
sc("a", 0.2, PS[1] - 0.1, head("a", "Your instructors", "Hi, I\'m <b>Verity</b>", cue(1, "Verity") - 0.3)
   + '<div class="card glass" id="a-c" style="top:230px;height:150px"><div class="big">Alberta AI Academy</div><div class="small">joined today by a new instructor</div></div>')
IN("#a-c", cue(1, "joined") - 0.2)
sc("b", PS[1], PS[2] - 0.1, head("b", "Your instructors", "And I\'m <b>Tristan</b>", cue(2, "Tristan") - 0.3)
   + '<div class="card glass" id="b-c" style="top:230px;height:150px"><div class="big">Every lesson</div><div class="small">one step at a time</div></div>')
IN("#b-c", cue(2, "guide") - 0.2)
sc("c", PS[2], PS[3] - 0.1, head("c", "How we work", "Verity <b>introduces</b>", PS[2] + 0.3)
   + '<div class="duo" style="top:240px"><div class="tile glass" id="c-1"><div class="k">First</div><div class="v">The topic</div></div><div class="tile glass" id="c-2"><div class="k">Then</div><div class="v">Why it matters</div></div></div>')
IN("#c-1", cue(3, "topic") - 0.2); IN("#c-2", cue(3, "why") - 0.2)
sc("d", PS[3], DUR + 0.5, head("d", "How we work", "Tristan <b>practises</b>", PS[3] + 0.3)
   + '<div class="duo" style="top:240px"><div class="tile glass" id="d-1"><div class="k">Walk through</div><div class="v">The practice</div></div><div class="tile glass" id="d-2"><div class="k">Your turn</div><div class="v">Try it yourself</div></div></div>')
IN("#d-1", cue(4, "practice") - 0.2); IN("#d-2", cue(4, "try") - 0.2); J[-3] = ""
