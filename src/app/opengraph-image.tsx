import { ImageResponse } from "next/og";

export const alt = "CampusOS — Your whole semester, in one calm tab.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          backgroundColor: "#08090c",
          backgroundImage:
            "radial-gradient(circle at 12% 0%, rgba(139,124,255,0.34), transparent 46%), radial-gradient(circle at 100% 100%, rgba(90,169,255,0.16), transparent 42%)",
          color: "#f0f1f5",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: 17,
              background: "#8b7cff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="38" height="38" viewBox="0 0 64 64" fill="none">
              <path
                d="M45.5 21.5A19 19 0 1 0 45.5 42.5"
                stroke="#0a0a0c"
                strokeWidth="6.4"
                strokeLinecap="round"
              />
              <circle cx="50" cy="14" r="2.9" fill="#0a0a0c" />
            </svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: -1 }}>CampusOS</span>
            <span style={{ fontSize: 16, color: "#9ca0ac" }}>Your college operating system</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 82,
              fontWeight: 700,
              lineHeight: 1.02,
              letterSpacing: -3.5,
            }}
          >
            <span>Your whole semester,</span>
            <span style={{ color: "#9ca0ac" }}>in one calm tab.</span>
          </div>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            {["Tasks", "Calendar", "Subjects", "Notes", "Glass widgets", "Works offline"].map(
              (label) => (
                <div
                  key={label}
                  style={{
                    display: "flex",
                    fontSize: 20,
                    padding: "10px 18px",
                    borderRadius: 999,
                    border: "1px solid rgba(255,255,255,0.14)",
                    background: "rgba(255,255,255,0.05)",
                    color: "#c8cbd6",
                  }}
                >
                  {label}
                </div>
              ),
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 22, color: "#9ca0ac" }}>
            Free · Installs without an app store
          </span>
          <span
            style={{
              display: "flex",
              fontSize: 22,
              fontWeight: 600,
              color: "#0a0a0c",
              background: "#8b7cff",
              padding: "12px 22px",
              borderRadius: 14,
            }}
          >
            campusos2028.vercel.app
          </span>
        </div>
      </div>
    ),
    size,
  );
}
