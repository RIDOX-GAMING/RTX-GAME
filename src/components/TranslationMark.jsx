export default function TranslationMark({ size = 112 }) {
  return (
    <img
      className="translation-mark"
      src="/translations/translation-mark.webp"
      width={size}
      height={size}
      alt="نشان ترجمه انگلیسی به فارسی"
      loading="eager"
      decoding="async"
      fetchPriority="high"
    />
  );
}
