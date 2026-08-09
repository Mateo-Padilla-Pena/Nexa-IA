/** Strip emoji / pictographs so replies stay plain text even if the model ignores the prompt. */
export function stripEmojis(text: string): string {
  return text
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\uFE0F|\u200D/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ *\n[ \t]+/g, '\n')
    .trim();
}
