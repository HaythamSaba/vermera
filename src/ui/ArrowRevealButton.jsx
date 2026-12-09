import { ArrowRight } from "lucide-react";

// "Arrow reveal" CTA: on hover or keyboard focus the pill's right end pulls
// in and a round arrow grows out of that side into the freed space; both
// tuck back when the pointer leaves. The button's footprint never changes:
// an invisible copy of the label sizes it, and the visible pill and circle
// are positioned inside that box, so nothing around it shifts.
//
// The motion is plain CSS transitions (not Framer Motion), so AppLayout's
// MotionConfig doesn't cover it: motion-reduce:transition-none keeps the
// state change but drops the animation.
const TRANSITION =
  "duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

const ArrowRevealButton = ({ content, onClick, type = "button", className = "" }) => (
  <button
    type={type}
    onClick={onClick}
    className={`group relative inline-flex h-13 cursor-pointer items-center rounded-full text-sm font-medium uppercase tracking-wide ${className}`}
  >
    {/* Sizer: sets the button's width; hidden from sight and screen readers. */}
    <span aria-hidden="true" className="invisible whitespace-nowrap px-12">
      {content}
    </span>

    {/* Pill: clipped from the right by the circle's width plus an 8px gap
        (3.25rem + 0.5rem = 3.75rem). clip-path, not width, so the shrink
        never triggers layout; the label slides half that distance to stay
        centred in what's left. */}
    <span
      className={`absolute inset-0 flex items-center justify-center whitespace-nowrap bg-babyblue text-charcoal [clip-path:inset(0_0_0_0_round_9999px)] transition-[clip-path] group-hover:[clip-path:inset(0_3.75rem_0_0_round_9999px)] group-focus-visible:[clip-path:inset(0_3.75rem_0_0_round_9999px)] ${TRANSITION}`}
    >
      <span
        className={`transition-transform group-hover:-translate-x-7.5 group-focus-visible:-translate-x-7.5 ${TRANSITION}`}
      >
        {content}
      </span>
    </span>

    {/* Arrow: grows from nothing at the pill's right end. */}
    <span
      aria-hidden="true"
      className={`absolute right-0 top-0 flex size-13 scale-0 items-center justify-center rounded-full bg-babyblue text-charcoal transition-transform group-hover:scale-100 group-focus-visible:scale-100 ${TRANSITION}`}
    >
      <ArrowRight className="size-5" strokeWidth={1.75} />
    </span>
  </button>
);

export default ArrowRevealButton;
