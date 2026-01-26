"use client";

export function AuroraBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-zinc-950">
      {/* Base gradient - subtle depth */}
      <div
        className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse 120% 80% at 50% 100%, rgba(30, 27, 75, 0.4) 0%, transparent 70%)",
        }}
      />

      {/* === BOTTOM AURORA WAVES === */}

      {/* Layer 1: Vibrant pink wave */}
      <div
        className="absolute inset-x-0 bottom-0 h-[55%] animate-aurora-drift"
        style={{
          background: "linear-gradient(to top, rgba(236, 72, 153, 0.95) 0%, rgba(219, 39, 119, 0.8) 30%, rgba(217, 70, 239, 0.5) 60%, transparent 100%)",
          clipPath: "ellipse(85% 100% at 50% 100%)",
        }}
      />

      {/* Layer 3a: Pale pink - LEFT PEAK */}
      <div
        className="absolute left-0 bottom-0 h-[30%] w-[55%] animate-aurora-pulse"
        style={{
          background: "linear-gradient(to top, rgba(244, 114, 182, 0.9) 0%, rgba(232, 121, 249, 0.7) 35%, rgba(192, 132, 252, 0.4) 65%, transparent 100%)",
          clipPath: "ellipse(100% 100% at 50% 100%)",
        }}
      />

      {/* Layer 3b: Pale pink - RIGHT PEAK */}
      <div
        className="absolute right-0 bottom-0 h-[72%] w-[52%] animate-aurora-drift-reverse"
        style={{
          background: "linear-gradient(to top, rgba(244, 114, 182, 0.9) 0%, rgba(232, 121, 249, 0.7) 35%, rgba(192, 132, 252, 0.4) 65%, transparent 100%)",
          clipPath: "ellipse(100% 100% at 50% 100%)",
        }}
      />

      {/* Layer 4a: Blue wave - LEFT ARC */}
      <div
        className="absolute left-0 bottom-0 h-[70%] w-[60%] animate-aurora-breathe"
        style={{
          background: "linear-gradient(to top, rgba(59, 130, 246, 0.95) 0%, rgba(79, 70, 229, 0.75) 30%, rgba(99, 102, 241, 0.4) 55%, transparent 100%)",
          clipPath: "ellipse(100% 100% at 50% 100%)",
        }}
      />

      {/* Layer 4b: Blue wave - RIGHT ARC */}
      <div
        className="absolute right-0 bottom-0 h-[65%] w-[58%] animate-aurora-breathe-delayed"
        style={{
          background: "linear-gradient(to top, rgba(59, 130, 246, 0.95) 0%, rgba(79, 70, 229, 0.75) 30%, rgba(99, 102, 241, 0.4) 55%, transparent 100%)",
          clipPath: "ellipse(100% 100% at 50% 100%)",
        }}
      />

      {/* Layer 4c: Blue VALLEY in center */}
      <div
        className="absolute left-[18%] right-[18%] bottom-0 h-[50%]"
        style={{
          background: "linear-gradient(to top, rgba(59, 130, 246, 0.8) 0%, rgba(99, 102, 241, 0.5) 40%, rgba(129, 140, 248, 0.25) 70%, transparent 100%)",
          clipPath: "ellipse(100% 100% at 50% 100%)",
        }}
      />

      {/* === FLOATING ORBS - Upper Distribution === */}

      {/* Top-right orb - blue */}
      <div
        className="absolute w-[400px] h-[400px] animate-aurora-float-delayed"
        style={{
          top: "8%",
          right: "5%",
          background: "radial-gradient(circle, rgba(59, 130, 246, 0.25) 0%, rgba(37, 99, 235, 0.12) 45%, transparent 70%)",
          filter: "blur(50px)",
        }}
      />

      {/* Mid-right orb - indigo */}
      <div
        className="absolute w-[300px] h-[300px] animate-aurora-pulse-slow"
        style={{
          top: "20%",
          right: "15%",
          background: "radial-gradient(circle, rgba(99, 102, 241, 0.22) 0%, rgba(79, 70, 229, 0.1) 50%, transparent 70%)",
          filter: "blur(40px)",
        }}
      />

      {/* Center-top small accent */}
      <div
        className="absolute w-[200px] h-[200px] animate-aurora-float"
        style={{
          top: "12%",
          left: "45%",
          background: "radial-gradient(circle, rgba(192, 132, 252, 0.18) 0%, transparent 60%)",
          filter: "blur(30px)",
        }}
      />

      {/* Right mid-height accent - cyan hint */}
      <div
        className="absolute w-[280px] h-[280px] animate-aurora-breathe"
        style={{
          top: "35%",
          right: "8%",
          background: "radial-gradient(circle, rgba(34, 211, 238, 0.12) 0%, rgba(6, 182, 212, 0.06) 50%, transparent 70%)",
          filter: "blur(40px)",
        }}
      />

      {/* Upper center large diffuse glow */}
      <div
        className="absolute w-[600px] h-[400px] animate-aurora-pulse-slow"
        style={{
          top: "15%",
          left: "50%",
          transform: "translateX(-50%)",
          background: "radial-gradient(ellipse, rgba(139, 92, 246, 0.1) 0%, rgba(124, 58, 237, 0.05) 50%, transparent 70%)",
          filter: "blur(70px)",
        }}
      />

      {/* === SUBTLE HIGHLIGHTS === */}

      {/* Subtle mid-center violet */}
      <div
        className="absolute w-[220px] h-[220px] animate-aurora-drift-slow"
        style={{
          top: "30%",
          left: "35%",
          background: "radial-gradient(circle, rgba(167, 139, 250, 0.08) 0%, transparent 60%)",
          filter: "blur(30px)",
        }}
      />

      {/* === TOP FADE === */}
      <div
        className="absolute inset-x-0 top-0 h-[15%]"
        style={{
          background: "linear-gradient(to bottom, rgba(9, 9, 11, 1) 0%, rgba(9, 9, 11, 0.6) 50%, transparent 100%)"
        }}
      />

      {/* === NOISE TEXTURE OVERLAY === */}
      <div
        className="absolute inset-0 opacity-[0.015]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
        }}
      />
    </div>
  );
}
