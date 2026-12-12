export default function TranslationMark({ size = 48 }) {
  return (
    <svg
      className="translation-mark"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label="نماد ترجمه از زبان انگلیسی به فارسی و برعکس"
    >
      <path className="translation-mark-arrow" d="M17 9C24 3 39 3 46 9" />
      <path className="translation-mark-arrow" d="m40 5 6 4-7 3" />
      <path className="translation-mark-arrow" d="M47 55c-8 6-23 6-30 0" />
      <path className="translation-mark-arrow" d="m23 59-6-4 7-3" />

      <path className="translation-mark-page" d="M7.5 15.5h17l6 6v27h-23z" />
      <path className="translation-mark-fold" d="M24.5 15.5v6h6" />
      <path className="translation-mark-page translation-mark-page-front" d="M32.5 20.5h16l6 6v27h-22z" />
      <path className="translation-mark-fold" d="M48.5 20.5v6h6" />

      <text className="translation-mark-latin" x="19.5" y="38" textAnchor="middle">A</text>
      <text className="translation-mark-persian" x="43.5" y="42" textAnchor="middle">ف</text>
    </svg>
  );
}
