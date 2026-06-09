export class UI {
  constructor() {
    this.el = {
      screenMode:      document.getElementById("screen-mode"),
      screenResultFree: document.getElementById("screen-result-free"),
      screenResultChallenge: document.getElementById("screen-result-challenge"),
      screenLoading:   document.getElementById("screen-loading"),
      controlsBar:     document.getElementById("controls-bar"),

      statusMsg:       document.getElementById("status-message"),
      pinchDot:        document.getElementById("pinch-dot"),
      challengeBanner: document.getElementById("challenge-banner"),
      targetWord:      document.getElementById("target-word"),

      // Buttons
      btnFreeDraw:     document.getElementById("btn-free-draw"),
      btnChallenge:    document.getElementById("btn-challenge"),
      btnUndo:         document.getElementById("btn-undo"),
      btnClear:        document.getElementById("btn-clear"),
      btnAskAI:        document.getElementById("btn-ask-ai"),
      btnMenu:         document.getElementById("btn-menu"),
      btnFreeAgain:    document.getElementById("btn-free-again"),
      btnFreeMenu:     document.getElementById("btn-free-menu"),
      btnChallengeAgain: document.getElementById("btn-challenge-again"),
      btnChallengeNext:  document.getElementById("btn-challenge-next"),
      btnChallengeMenu:  document.getElementById("btn-challenge-menu"),

      // Free draw result
      resultGuess:     document.getElementById("result-guess"),
      barConfidence:   document.getElementById("bar-confidence"),
      textConfidence:  document.getElementById("text-confidence"),
      resultFeedback:  document.getElementById("result-feedback"),

      // Challenge result
      resultMatchIcon: document.getElementById("result-match-icon"),
      resultScoreText: document.getElementById("result-score-text"),
      barScore:        document.getElementById("bar-score"),
      textScore:       document.getElementById("text-score"),
      resultChallengeFeedback: document.getElementById("result-challenge-feedback"),
    };
  }

  // ── Helpers ──────────────────────────────────────────────────
  _hideAll() {
    for (const el of [
      this.el.screenMode, this.el.screenResultFree,
      this.el.screenResultChallenge, this.el.screenLoading
    ]) el.classList.add("hidden");
  }

  _animateBar(barEl, labelEl, value, labelText) {
    barEl.style.width = "0%";
    labelEl.textContent = labelText;
    // Defer so the CSS transition fires.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      barEl.style.width = `${value}%`;
    }));
  }

  // ── Public API ───────────────────────────────────────────────
  setStatus(msg) { this.el.statusMsg.textContent = msg; }

  setPinching(on) { this.el.pinchDot.classList.toggle("active", on); }

  showModeScreen() {
    this._hideAll();
    this.el.controlsBar.classList.add("hidden");
    this.el.challengeBanner.classList.add("hidden");
    this.el.screenMode.classList.remove("hidden");
  }

  showDrawingUI(mode, target = null) {
    this._hideAll();
    this.el.controlsBar.classList.remove("hidden");
    if (mode === "challenge" && target) {
      this.el.targetWord.textContent = target;
      this.el.challengeBanner.classList.remove("hidden");
    } else {
      this.el.challengeBanner.classList.add("hidden");
    }
  }

  showLoading() { this._hideAll(); this.el.screenLoading.classList.remove("hidden"); }

  showFreeResult(data) {
    this._hideAll();
    const conf = clamp(data.confidence ?? 75);
    this.el.resultGuess.textContent  = data.guess    || "Something wonderful!";
    this.el.resultFeedback.textContent = `"${data.feedback || "Amazing drawing!"}"`;
    this._animateBar(this.el.barConfidence, this.el.textConfidence, conf, `${conf}% confident`);
    this.el.screenResultFree.classList.remove("hidden");
  }

  showChallengeResult(data) {
    this._hideAll();
    const score = clamp(data.score ?? 75);
    const isMatch = data.match !== false;
    this.el.resultMatchIcon.textContent  = isMatch ? "🎉" : "✨";
    this.el.resultScoreText.textContent  = `Score: ${score}`;
    this.el.resultChallengeFeedback.textContent = `"${data.feedback || "Keep going!"}"`;
    this._animateBar(this.el.barScore, this.el.textScore, score, `${score} / 100`);
    this.el.screenResultChallenge.classList.remove("hidden");
  }

  showToast(msg) {
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 4000);
  }

  // ── Event wiring ─────────────────────────────────────────────
  on(btnKey, fn) { this.el[btnKey].addEventListener("click", fn); }
}

function clamp(v) { return Math.min(100, Math.max(0, Math.round(v))); }
