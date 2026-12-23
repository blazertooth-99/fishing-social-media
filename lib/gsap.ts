import gsap from "gsap";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function animateSubtleEntrance(
  targets: gsap.TweenTarget,
  opts?: {
    y?: number;
    x?: number;
    duration?: number;
    stagger?: number;
    delay?: number;
  },
) {
  if (prefersReducedMotion()) return null;
  return gsap.from(targets, {
    y: opts?.y ?? 10,
    x: opts?.x ?? 0,
    opacity: 0,
    duration: opts?.duration ?? 0.35,
    stagger: opts?.stagger ?? 0.04,
    delay: opts?.delay ?? 0,
    ease: "power2.out",
    force3D: true,
    clearProps: "transform,opacity",
  });
}

export function animatePanelSwap(
  target: gsap.TweenTarget,
  opts?: { y?: number; duration?: number },
) {
  if (prefersReducedMotion()) return null;
  return gsap.fromTo(
    target,
    { opacity: 0.45, y: opts?.y ?? 8 },
    {
      opacity: 1,
      y: 0,
      duration: opts?.duration ?? 0.24,
      ease: "power2.out",
      force3D: true,
      clearProps: "transform,opacity",
    },
  );
}
