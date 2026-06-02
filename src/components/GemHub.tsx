import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import gemArt from "../assets/ruby.png";
import { POWERS, POWER_ORDER, SHORT_NAME } from "../powers";
import { POWER_ICONS } from "../icons";
import type { PowerKey, TierLevel } from "../types";

const SVGNS = "http://www.w3.org/2000/svg";
const SW = 412;
const SH = 360;
const CX = 206;
const CY = 180;

export interface GemHandle {
  /** gem charge + shake (on open / tap). */
  pulse: () => void;
  /** full activation: flame lick up the wire, ember burst, heat ring, shake, flash, fuse light. */
  dramatize: (key: PowerKey) => void;
}

interface Props {
  unlocked: Record<PowerKey, TierLevel>;
  onOpenPower: (key: PowerKey) => void;
  onManage: (key: PowerKey) => void;
  flashRef: React.RefObject<HTMLDivElement>;
}

/** A smooth, wavy "flame lick" polyline that tapers to its endpoints. */
function flamePts(x1: number, y1: number, x2: number, y2: number, seg: number, amp: number) {
  const pts: [number, number][] = [[x1, y1]];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len; // unit perpendicular
  const ny = dx / len;
  const phase = Math.random() * Math.PI * 2;
  const dir = Math.random() < 0.5 ? 1 : -1;
  for (let i = 1; i < seg; i++) {
    const t = i / seg;
    const taper = Math.sin(t * Math.PI); // 0 at both ends, 1 in the middle
    const off = Math.sin(t * Math.PI * 2 + phase) * amp * taper * dir;
    pts.push([x1 + dx * t + nx * off, y1 + dy * t + ny * off]);
  }
  pts.push([x2, y2]);
  return pts;
}

const EMBER_COLORS = ["#ffe0a0", "#ffc15a", "#ff8a3c", "#ff5a2c"];

/** Spawn a single rising/drifting ember (SVG circle) that floats and fades, then self-removes. */
function spawnEmber(
  fx: SVGSVGElement,
  x: number,
  y: number,
  opts: { dx?: number; dy?: number; dur?: number; r?: number } = {},
) {
  const c = document.createElementNS(SVGNS, "circle");
  const r = opts.r ?? 1.4 + Math.random() * 2.2;
  c.setAttribute("cx", x.toFixed(1));
  c.setAttribute("cy", y.toFixed(1));
  c.setAttribute("r", r.toFixed(1));
  c.setAttribute("fill", EMBER_COLORS[(Math.random() * EMBER_COLORS.length) | 0]);
  c.setAttribute("class", "ember");
  const dx = opts.dx ?? (Math.random() * 2 - 1) * 26;
  const dy = opts.dy ?? -(34 + Math.random() * 54);
  const dur = opts.dur ?? 0.9 + Math.random() * 0.8;
  c.style.setProperty("--dx", `${dx.toFixed(1)}px`);
  c.style.setProperty("--dy", `${dy.toFixed(1)}px`);
  c.style.setProperty("--dur", `${dur.toFixed(2)}s`);
  fx.appendChild(c);
  setTimeout(() => c.remove(), dur * 1000 + 80);
}

export const GemHub = forwardRef<GemHandle, Props>(function GemHub(
  { unlocked, onOpenPower, onManage, flashRef },
  ref,
) {
  const sapphireRef = useRef<HTMLDivElement>(null);
  const wiresRef = useRef<SVGSVGElement>(null);
  const fxRef = useRef<SVGSVGElement>(null);
  const fxOverRef = useRef<SVGSVGElement>(null); // viewport overlay that paints above the drawer
  const pressTimer = useRef<number | null>(null);

  // stable wire midpoint jitter per node
  const wireGeom = useMemo(() => {
    const g: Record<string, { d: string }> = {};
    for (const key of POWER_ORDER) {
      if (unlocked[key] === 0) continue; // locked → no wire
      const n = POWERS[key].node;
      const nx = (SW * n.x) / 100;
      const ny = (SH * n.y) / 100;
      const mx = (nx + CX) / 2 + (Math.random() * 20 - 10);
      const my = (ny + CY) / 2 + (Math.random() * 16 - 8);
      g[key] = { d: `M${nx} ${ny} Q${mx} ${my} ${CX} ${CY}` };
    }
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Object.values(unlocked).join(",")]);

  function fireFlash() {
    const f = flashRef.current;
    if (!f) return;
    f.style.transition = "none";
    f.style.opacity = ".62";
    void f.offsetWidth;
    f.style.transition = "opacity .5s ease";
    f.style.opacity = "0";
  }

  function pulse() {
    const s = sapphireRef.current;
    if (!s) return;
    s.classList.remove("fire");
    void s.offsetWidth;
    s.classList.add("fire");
    setTimeout(() => s.classList.remove("fire"), 680);
  }

  /** A flame lick that races from a node to the gem, trailing embers, on the given FX layer. */
  function drawFlame(fx: SVGSVGElement, x1: number, y1: number, x2: number, y2: number) {
    const pts = flamePts(x1, y1, x2, y2, 9, 15);
    const d = "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L ");
    const mk = (stroke: string, w: string) => {
      const p = document.createElementNS(SVGNS, "path");
      p.setAttribute("d", d);
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", stroke);
      p.setAttribute("stroke-width", w);
      p.setAttribute("stroke-linecap", "round");
      p.setAttribute("class", "flame");
      return p;
    };
    const glow = mk("rgba(255,80,36,.5)", "9");
    const mid = mk("rgba(255,150,60,.85)", "4");
    const core = mk("#fff2c8", "1.6");
    fx.appendChild(glow);
    fx.appendChild(mid);
    fx.appendChild(core);
    setTimeout(() => {
      glow.remove();
      mid.remove();
      core.remove();
    }, 560);
    // a few embers peel off the flame as it travels
    for (let i = 0; i < 5; i++) {
      const p = pts[1 + ((Math.random() * (pts.length - 2)) | 0)];
      spawnEmber(fx, p[0], p[1], { dy: -(18 + Math.random() * 30), dx: (Math.random() * 2 - 1) * 16, dur: 0.6 + Math.random() * 0.5 });
    }
  }

  function dramatize(key: PowerKey) {
    pulse();
    fireFlash();
    // Activation always fires from the open drawer, so paint the burst on the
    // viewport overlay (above the drawer) using on-screen pixel coordinates.
    const over = fxOverRef.current;
    const gem = sapphireRef.current;
    if (over && gem) {
      const gr = gem.getBoundingClientRect();
      const gx = gr.left + gr.width / 2;
      const gy = gr.top + gr.height / 2;

      // heat-shimmer shockwave ring centred on the gem
      const ring = document.createElementNS(SVGNS, "circle");
      ring.setAttribute("cx", gx.toFixed(1));
      ring.setAttribute("cy", gy.toFixed(1));
      ring.setAttribute("r", "16");
      ring.setAttribute("fill", "none");
      ring.setAttribute("stroke", "#ff8a3c");
      ring.setAttribute("stroke-width", "3");
      ring.setAttribute("class", "ring");
      ring.style.transformOrigin = `${gx}px ${gy}px`;
      over.appendChild(ring);
      setTimeout(() => ring.remove(), 680);

      // a burst of embers erupting from the gem, up and over the drawer
      for (let i = 0; i < 20; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rr = Math.random() * 12;
        spawnEmber(over, gx + Math.cos(ang) * rr, gy + Math.sin(ang) * rr, {
          dx: Math.cos(ang) * (18 + Math.random() * 30),
          dy: -(26 + Math.random() * 84),
          dur: 0.8 + Math.random() * 0.9,
        });
      }

      // flame lick from the firing node into the gem
      const disc = document.querySelector<HTMLElement>(`[data-node="${key}"] .disc`);
      if (disc) {
        const nr = disc.getBoundingClientRect();
        drawFlame(over, nr.left + nr.width / 2, nr.top + nr.height / 2, gx, gy);
      }
    }
    // briefly light the wire like a fuse (in-stage; shows once the drawer closes)
    const wire = wiresRef.current?.querySelector<SVGPathElement>(`path[data-key="${key}"]`);
    if (wire) {
      wire.setAttribute("stroke", "rgba(255,170,90,.95)");
      wire.setAttribute("stroke-width", "2.6");
      setTimeout(() => {
        wire.setAttribute("stroke", "rgba(233,189,76,.32)");
        wire.setAttribute("stroke-width", "1.2");
      }, 620);
    }
  }

  useImperativeHandle(ref, () => ({ pulse, dramatize }));

  // idle ambient: embers smouldering off the gem
  useEffect(() => {
    const id = window.setInterval(() => {
      const fx = fxRef.current;
      if (!fx) return;
      const count = 1 + ((Math.random() * 2) | 0);
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rr = 26 + Math.random() * 26;
        const x = CX + Math.cos(ang) * rr;
        const y = CY + Math.sin(ang) * rr * 0.62 + 8; // bias toward the gem's lower half
        spawnEmber(fx, x, y, { dy: -(40 + Math.random() * 46), dx: (Math.random() * 2 - 1) * 16, dur: 1.2 + Math.random() * 0.9 });
      }
    }, 1400);
    return () => window.clearInterval(id);
  }, []);

  function startPress(key: PowerKey) {
    pressTimer.current = window.setTimeout(() => {
      pressTimer.current = null;
      onManage(key);
    }, 500);
  }
  function endPress(key: PowerKey, active: boolean) {
    if (pressTimer.current !== null) {
      window.clearTimeout(pressTimer.current);
      pressTimer.current = null;
      if (active) onOpenPower(key);
    }
  }

  return (
    <div className="stage" id="stage">
      <svg className="wires" ref={wiresRef} viewBox={`0 0 ${SW} ${SH}`} preserveAspectRatio="none">
        {POWER_ORDER.filter((k) => wireGeom[k]).map((k) => {
          const active = POWERS[k].kind === "active";
          return (
            <path
              key={k}
              data-key={k}
              d={wireGeom[k].d}
              fill="none"
              stroke={active ? "rgba(233,189,76,.32)" : "rgba(226,59,59,.28)"}
              strokeWidth="1.2"
            />
          );
        })}
      </svg>
      <svg className="fx" ref={fxRef} viewBox={`0 0 ${SW} ${SH}`} preserveAspectRatio="none" />
      {/* viewport overlay: activation embers/flame paint here so they show over the drawer */}
      <svg
        className="fx-over"
        ref={fxOverRef}
        style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", pointerEvents: "none", zIndex: 60 }}
      />

      <div className="sapphire" ref={sapphireRef} onClick={pulse} title="Rogmir's Ruby">
        <img className="gemArt" src={gemArt} alt="Rogmir's Ruby" width={156} />
      </div>

      {POWER_ORDER.map((key) => {
        const meta = POWERS[key];
        const level = unlocked[key];
        const locked = level === 0;
        const passive = meta.kind === "passive";
        const active = meta.kind === "active" && !locked;
        const Icon = POWER_ICONS[meta.icon];
        const cls = "node" + (passive ? " passive" : "") + (locked ? " locked" : "");
        return (
          <div
            key={key}
            className={cls}
            data-node={key}
            style={{
              left: `calc(${meta.node.x}% - 42px)`,
              top: `calc(${meta.node.y}% - 36px)`,
            }}
            onPointerDown={() => startPress(key)}
            onPointerUp={() => endPress(key, active)}
            onPointerLeave={() => {
              if (pressTimer.current !== null) {
                window.clearTimeout(pressTimer.current);
                pressTimer.current = null;
              }
            }}
          >
            <div className="disc">
              <Icon size={24} stroke={1.75} />
            </div>
            <div className="nm">{SHORT_NAME[key]}</div>
            <div className="pips">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={"pip2" + (passive ? " passive" : "") + (i <= level ? " on" : "")}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
});
