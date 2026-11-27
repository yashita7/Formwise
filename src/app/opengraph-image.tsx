import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", padding: 76, background: "#FAF7F2", color: "#14213D", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", flexDirection: "column", width: 670 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, color: "#0F766E", fontSize: 30, fontWeight: 700 }}>BoloForm</div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 55, fontSize: 74, fontWeight: 800, letterSpacing: -4, lineHeight: 1.08 }}>
          <span>Bolo, form</span><span style={{ color: "#0F766E" }}>bhar jaayega.</span>
        </div>
        <div style={{ marginTop: 30, fontSize: 26, color: "#5B6475" }}>A clearer way to practice filling forms.</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: 340, padding: 28, gap: 18, borderRadius: 24, border: "1px solid #E7E1D6", background: "#FFFFFF", boxShadow: "0 12px 36px #14213D12" }}>
        <div style={{ display: "flex", color: "#0F766E", fontWeight: 700, fontSize: 20 }}>Sample scholarship form</div>
        {["Full name", "Date of birth", "Course applied"].map(label => (
          <div key={label} style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <div style={{ fontSize: 17, fontWeight: 700 }}>{label}</div>
            <div style={{ height: 35, borderRadius: 8, border: "1px solid #DCE8DF", background: "#F4F8F5" }} />
          </div>
        ))}
      </div>
    </div>,
    size,
  );
}
