export type OrbState = "idle" | "listening" | "speaking";

export function Orb({ state = "idle" }: { state?: OrbState }) {
  return (
    <div className="orb" data-state={state} aria-hidden="true">
      <div className="orb-ring" />
      <div className="orb-center">
        <span /><span /><span /><span /><span />
      </div>
    </div>
  );
}
