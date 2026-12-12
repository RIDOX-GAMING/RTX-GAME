export default function TranslationMark({ size = 48 }) {
  return (
    <span
      className="translation-mark"
      style={{ width: size, height: size, fontSize: size }}
      role="img"
      aria-label="Aف؛ نشان ترجمه به فارسی"
    >
      <span className="translation-mark-latin">A</span>
      <span className="translation-mark-persian">ف</span>
    </span>
  );
}
