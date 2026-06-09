const LINE_WIDTH = 7;
const GLOW_WIDTH = 22;
const LINE_COLOR = "rgba(255, 220, 50, 0.95)";
const GLOW_COLOR = "rgba(255, 200, 30, 0.22)";

export class DrawingEngine {
  constructor(canvasEl) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext("2d");

    // Off-screen canvas stores completed strokes so we never redraw them all.
    this._persistent = document.createElement("canvas");
    this._persistCtx = this._persistent.getContext("2d");

    this._strokes = [];      // array of completed stroke point-arrays
    this._current = [];      // points in the stroke being drawn right now
    this._drawing = false;

    this._cursorPos = null;
    this._cursorPinching = false;

    this._syncSize();
    window.addEventListener("resize", () => this._syncSize());
  }

  _syncSize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    const w = Math.round(width)  || window.innerWidth;
    const h = Math.round(height) || window.innerHeight;

    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width  = w;
      this.canvas.height = h;
      this._persistent.width  = w;
      this._persistent.height = h;
      // Redraw persisted strokes at new size (coordinates were stored in pixels,
      // so a resize loses them — acceptable for this demo; just clear).
      this._strokes = [];
      this._current = [];
      this._drawing = false;
    }
  }

  /** Call every animation frame with the normalised finger position. */
  update(nx, ny, isPinching) {
    // Mirror X: MediaPipe gives coords in un-mirrored video space.
    const x = (1 - nx) * this.canvas.width;
    const y = ny * this.canvas.height;

    this._cursorPos = { x, y };
    this._cursorPinching = isPinching;

    if (isPinching) {
      if (!this._drawing) {
        this._drawing = true;
        this._current = [{ x, y }];
      } else {
        this._current.push({ x, y });
      }
    } else if (this._drawing) {
      this._commitStroke();
    }

    this._render();
  }

  /** Call when the hand leaves the frame so strokes finish cleanly. */
  endStroke() {
    if (this._drawing) this._commitStroke();
    this._cursorPos = null;
    this._render();
  }

  _commitStroke() {
    this._drawing = false;
    if (this._current.length > 1) {
      this._drawStroke(this._persistCtx, this._current);
      this._strokes.push([...this._current]);
    }
    this._current = [];
  }

  _render() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(this._persistent, 0, 0);

    if (this._current.length > 1) this._drawStroke(ctx, this._current);

    this._drawCursor();
  }

  _drawStroke(ctx, pts) {
    if (pts.length < 2) return;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Glow pass
    ctx.strokeStyle = GLOW_COLOR;
    ctx.lineWidth = GLOW_WIDTH;
    this._smoothPath(ctx, pts);

    // Crisp pass
    ctx.strokeStyle = LINE_COLOR;
    ctx.lineWidth = LINE_WIDTH;
    this._smoothPath(ctx, pts);
  }

  // Quadratic-bezier smoothing through midpoints.
  _smoothPath(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      const my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    ctx.stroke();
  }

  _drawCursor() {
    if (!this._cursorPos) return;
    const { ctx } = this;
    const { x, y } = this._cursorPos;

    if (this._cursorPinching) {
      // Filled dot — pen is down
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 220, 50, 0.7)";
      ctx.fill();
    } else {
      // Ring + centre dot — pen is up
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
      ctx.fill();
    }
  }

  undo() {
    if (this._strokes.length === 0) return;
    this._strokes.pop();
    this._persistCtx.clearRect(0, 0, this._persistent.width, this._persistent.height);
    for (const s of this._strokes) this._drawStroke(this._persistCtx, s);
    this._render();
  }

  clear() {
    this._strokes = [];
    this._current = [];
    this._drawing = false;
    this._persistCtx.clearRect(0, 0, this._persistent.width, this._persistent.height);
    this._render();
  }

  isEmpty() {
    return this._strokes.length === 0 && this._current.length === 0;
  }

  /**
   * Export the drawing as a PNG data-URL with a white background and black lines —
   * easier for Gemini to interpret than bright yellow on transparent.
   */
  exportImage() {
    const exp = document.createElement("canvas");
    exp.width  = this.canvas.width;
    exp.height = this.canvas.height;
    const ectx = exp.getContext("2d");

    ectx.fillStyle = "#ffffff";
    ectx.fillRect(0, 0, exp.width, exp.height);

    ectx.lineCap  = "round";
    ectx.lineJoin = "round";
    ectx.strokeStyle = "#111111";
    ectx.lineWidth = LINE_WIDTH + 1;

    for (const stroke of this._strokes) this._smoothPath(ectx, stroke);

    return exp.toDataURL("image/png");
  }
}
