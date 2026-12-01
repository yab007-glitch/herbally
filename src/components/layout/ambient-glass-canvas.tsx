/**
 * Pure-CSS atmospheric backdrop behind translucent glass surfaces.
 *
 * Uses three oversized radial aurora orbs plus a masked micro-grid so cards,
 * navigation bars, and the command console refract gentle depth with zero JS
 * overhead, zero layout shift, and automatic reduced-motion / print opt-outs.
 */
export function AmbientGlassCanvas() {
  return (
    <div
      aria-hidden="true"
      className="ambient-glass-canvas pointer-events-none fixed inset-0 -z-10 overflow-hidden no-print"
    >
      <div className="ambient-glass-grid hidden md:block absolute inset-0" />
      <div className="ambient-glass-orb-1 hidden lg:block absolute -top-40 -left-32 h-[34rem] w-[34rem] rounded-full sm:h-[42rem] sm:w-[42rem]" />
      <div className="ambient-glass-orb-2 hidden lg:block absolute -top-28 -right-36 h-[32rem] w-[32rem] rounded-full sm:h-[40rem] sm:w-[40rem]" />
      <div className="ambient-glass-orb-3 hidden lg:block absolute top-[45%] left-1/2 h-[28rem] w-[42rem] -translate-x-1/2 rounded-full" />
    </div>
  );
}
