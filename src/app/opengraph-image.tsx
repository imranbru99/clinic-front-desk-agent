import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Medical Clinic Front-Desk Agent";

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
          background: "#0e1614",
          color: "#e7f3ef",
          padding: "72px",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 4, textTransform: "uppercase", color: "#7dccc4" }}>Scheduling and intake</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 68, lineHeight: 1.05, maxWidth: 900 }}>Medical Clinic Front-Desk Agent</div>
          <div style={{ fontSize: 28, color: "#b7cdc6", maxWidth: 860 }}>
            Book a slot, finish an intake checklist, and keep the day schedule honest. Not a diagnosis tool.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
