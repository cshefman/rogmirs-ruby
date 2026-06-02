import { forwardRef, useMemo } from "react";

/** Ambient forge-fire backdrop (hearth glow + rising embers) + the screen-flash layer used on fire. */
export const Sky = forwardRef<HTMLDivElement>(function Sky(_props, flashRef) {
  // a stable field of drifting embers with varied position / timing
  const embers = useMemo(
    () =>
      Array.from({ length: 18 }, () => ({
        left: Math.random() * 100, // vw
        size: 3 + Math.random() * 4, // px
        duration: 7 + Math.random() * 9, // s
        delay: -Math.random() * 16, // s (negative → mid-flight at load)
        drift: (Math.random() * 2 - 1) * 60, // px horizontal drift
      })),
    [],
  );

  return (
    <>
      <div className="sky">
        <div className="firelight" />
        <div className="firelight b" />
        {embers.map((e, i) => (
          <span
            key={i}
            className="bgember"
            style={{
              left: `${e.left}vw`,
              width: e.size,
              height: e.size,
              animationDuration: `${e.duration}s`,
              animationDelay: `${e.delay}s`,
              ["--drift" as string]: `${e.drift}px`,
            }}
          />
        ))}
      </div>
      {/* fire-flash overlay (opacity driven imperatively) */}
      <div
        ref={flashRef}
        style={{
          position: "fixed",
          inset: 0,
          background:
            "radial-gradient(700px 500px at 50% 30%, rgba(255,150,90,.5), rgba(255,150,90,0) 70%)",
          opacity: 0,
          pointerEvents: "none",
          zIndex: 1,
        }}
      />
    </>
  );
});
