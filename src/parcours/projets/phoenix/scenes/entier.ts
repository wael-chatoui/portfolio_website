/** Keeps hyphenated words (pre-booking, pré-réservation) whole: a word joiner after the hyphen forbids a line break there. */
export const entier = (texte: string) => texte.replaceAll('-', '-⁠');
