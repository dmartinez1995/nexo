/**
 * Devuelve un alias / nombre corto limpio para cabeceras, píldoras y tarjetas
 * estrechas sin truncados feos ("Daniel Alejandro Martínez" -> "Daniel").
 * Si el primer nombre supera `maxLen`, añade puntos suspensivos de forma segura.
 */
export function getShortName(fullName: string, maxLen = 13): string {
  const clean = fullName.trim();
  if (!clean) return '';
  const firstWord = clean.split(/\s+/)[0] ?? clean;
  if (firstWord.length <= maxLen) return firstWord;
  return `${firstWord.slice(0, Math.max(2, maxLen - 1))}…`;
}
