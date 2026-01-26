"use client";

export function SubtleAuroraBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-zinc-950">
      {/* Base gradient - subtle depth */}
      <div
        className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse 120% 80% at 50% 100%, rgba(30, 27, 75, 0.15) 0%, transparent 70%)",
        }}
      />

      {/* === SUBTLE BOTTOM AURORA WAVES === */}

      {/* Layer 1: Subtle pink wave - toned down */}
      <div
        className="absolute inset-x-0 bottom-0 h-[35%] animate-aurora-drift"
        style={{
          background: "linear-gradient(to top, rgba(236, 72, 153, 0.12) 0%, rgba(219, 39, 119, 0.08) 30%, rgba(217, 70, 239, 0.04) 60%, transparent 100%)",
          clipPath: "ellipse(85% 100% at 50% 100%)",
        }}
      />

      {/* Layer 2: Subtle blue wave - LEFT */}
      <div
        className="absolute left-0 bottom-0 h-[45%] w-[60%] animate-aurora-breathe"
        style={{
          background: "linear-gradient(to top, rgba(59, 130, 246, 0.15) 0%, rgba(79, 70, 229, 0.08) 30%, rgba(99, 102, 241, 0.04) 55%, transparent 100%)",
          clipPath: "ellipse(100% 100% at 50% 100%)",
        }}
      />

      {/* Layer 3: Subtle blue wave - RIGHT */}
      <div
        className="absolute right-0 bottom-0 h-[40%] w-[55%] animate-aurora-breathe-delayed"
        style={{
          background: "linear-gradient(to top, rgba(59, 130, 246, 0.12) 0%, rgba(79, 70, 229, 0.06) 30%, rgba(99, 102, 241, 0.03) 55%, transparent 100%)",
          clipPath: "ellipse(100% 100% at 50% 100%)",
        }}
      />

      {/* === CORNER FLOATING ORBS === */}

      {/* Bottom-left orb - blue */}
      <div
        className="absolute w-[300px] h-[300px] animate-aurora-float-delayed"
        style={{
          bottom: "5%",
          left: "5%",
          background: "radial-gradient(circle, rgba(59, 130, 246, 0.08) 0%, rgba(37, 99, 235, 0.04) 45%, transparent 70%)",
          filter: "blur(40px)",
        }}
      />

      {/* Bottom-right orb - violet */}
      <div
        className="absolute w-[280px] h-[280px] animate-aurora-pulse-slow"
        style={{
          bottom: "8%",
          right: "8%",
          background: "radial-gradient(circle, rgba(139, 92, 246, 0.1) 0%, rgba(124, 58, 237, 0.05) 50%, transparent 70%)",
          filter: "blur(40px)",
        }}
      />

      {/* Top-right small accent - cyan hint */}
      <div
        className="absolute w-[200px] h-[200px] animate-aurora-breathe"
        style={{
          top: "10%",
          right: "10%",
          background: "radial-gradient(circle, rgba(34, 211, 238, 0.06) 0%, rgba(6, 182, 212, 0.03) 50%, transparent 70%)",
          filter: "blur(30px)",
        }}
      />

      {/* === NOISE TEXTURE OVERLAY === */}
      <div
        className="absolute inset-0 opacity-[0.012]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
        }}
      />
    </div>
  );
}
