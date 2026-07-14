
export const T = {
  bg: "#f5f8f6",
  bgDeep: "#ffffff",
  surface: "#ffffff",
  surfaceHigh: "#edf3ef",
  border: "rgba(15,42,30,0.08)",
  borderMid: "rgba(15,42,30,0.14)",
  accent: "#1f8a4c",
  accentDim: "#176b3a",
  accentGlow: "rgba(31,138,76,0.14)",
  accentSubtle: "rgba(31,138,76,0.07)",
  textPrimary: "#0f1f17",
  textSec: "#475a52",
  textMuted: "#7a8a82",
  fontDisplay: "'Ubuntu Sans', sans-serif",
  fontBody: "'Ubuntu Sans', sans-serif",
  radius: "14px",
  radiusSm: "10px",
  radiusLg: "20px",
};

export const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');
    
    .gw-container {
      width: 100%;
      max-width: 1280px;
      margin: 0 auto;
      padding: 0 clamp(20px, 5vw, 64px);
    }
    
    .gw-reveal {
      opacity: 0;
      transform: translateY(20px);
      transition: opacity 0.55s ease, transform 0.55s ease;
    }
    .gw-reveal.visible {
      opacity: 1;
      transform: translateY(0);
    }
    
    .gw-card {
      background: #fff;
      border: 1px solid ${T.border};
      border-radius: ${T.radiusLg};
      transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s;
      overflow: hidden;
    }
    .gw-card:hover {
      border-color: rgba(31,138,76,0.28);
      transform: translateY(-3px);
      box-shadow: 0 12px 30px rgba(15,42,30,0.09);
    }
    
    .gw-btn-primary {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 26px;
      background: ${T.accent};
      color: #fff;
      font-family: ${T.fontDisplay};
      font-weight: 600;
      font-size: 14px;
      border-radius: ${T.radiusSm};
      transition: all 0.2s;
      letter-spacing: 0.2px;
      min-height: 44px;
      white-space: nowrap;
      box-shadow: 0 2px 8px rgba(31,138,76,0.22);
      cursor: pointer;
      border: none;
    }
    .gw-btn-primary:hover {
      background: ${T.accentDim};
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(31,138,76,0.28);
    }
    
    .gw-btn-outline {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 22px;
      background: transparent;
      border: 1.5px solid ${T.borderMid};
      color: ${T.textPrimary};
      font-family: ${T.fontDisplay};
      font-weight: 600;
      font-size: 13px;
      border-radius: ${T.radiusSm};
      transition: all 0.2s;
      cursor: pointer;
    }
    .gw-btn-outline:hover {
      border-color: ${T.accent};
      color: ${T.accentDim};
      transform: translateY(-1px);
    }
    
    .gw-chip {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 5px 13px;
      background: ${T.accentSubtle};
      border: 1px solid rgba(31,138,76,0.18);
      color: ${T.accentDim};
      font-family: ${T.fontDisplay};
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      border-radius: 100px;
    }
    .gw-chip::before {
      content: '';
      width: 5px;
      height: 5px;
      background: ${T.accent};
      border-radius: 50%;
      animation: gw-pulse-dot 2s ease-in-out infinite;
      flex-shrink: 0;
    }
    
    @keyframes gw-pulse-dot {
      0%, 100% { transform: scale(1); opacity: 0.7; }
      50% { transform: scale(1.4); opacity: 1; }
    }
    
    @keyframes gw-shimmer {
      0% { background-position: -400px 0; }
      100% { background-position: 400px 0; }
    }
    
    .gw-skeleton {
      background: linear-gradient(90deg, #e8efe9 25%, #d4e4d9 50%, #e8efe9 75%);
      background-size: 800px 100%;
      animation: gw-shimmer 1.4s ease-in-out infinite;
      border-radius: 8px;
    }
  `}</style>
);