export default function FarsiMark({ size = 18, color = "inherit", glow = false, className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={["farsi-mark", className].filter(Boolean).join(" ")}
      style={{
        display: "inline-flex",
        flex: "0 0 auto",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        fontSize: `${size * 1.05}px`,
        fontFamily: '"Vazirmatn", Tahoma, Arial, sans-serif',
        fontWeight: 900,
        lineHeight: 1,
        textAlign: "center",
        color,
        filter: glow ? "drop-shadow(0 0 15px rgba(239,185,112,.3))" : undefined,
        transform: glow ? "rotate(8deg)" : undefined,
      }}
    >
      ف
    </span>
  );
}
