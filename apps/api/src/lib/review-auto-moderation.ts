/**
 * Publicación automática de reseñas de dueños verificados.
 * Una reseña se publica sola sólo si quien la escribe tiene la unidad reclamada a su nombre,
 * la lectura NFC asociada fue válida y el texto pasa controles automáticos.
 * Todo lo demás queda pendiente para revisión de la marca (nunca se descarta en silencio).
 */
export type AutoModerationInput = {
  title: string;
  body: string;
  hasOwnership: boolean;
  nfcValidated: boolean;
};

export type AutoModerationDecision = {
  publish: boolean;
  moderationStatus: "approved" | "pending";
  visibility: "public" | "private";
  reasons: string[];
};

const URL_PATTERN = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|ar|io|ly|me|info|biz|shop|xyz)\b)/i;
const EMAIL_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE_PATTERN = /(\+?\d[\d\s().-]{7,}\d)/;
const BLOCKED_WORDS = [
  "puta", "puto", "mierda", "pelotudo", "pelotuda", "boludo", "boluda", "concha", "forro", "idiota", "imbecil", "imbécil",
  "estafa", "estafadores", "chorros", "fuck", "shit", "bitch", "scam", "porra", "merda", "caralho",
];
const BLOCKED_PATTERN = new RegExp(`\\b(${BLOCKED_WORDS.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "i");

function shoutingRatio(text: string) {
  const letters = text.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, "");
  if (letters.length < 12) return 0;
  const upper = letters.replace(/[^A-ZÁÉÍÓÚÑ]/g, "").length;
  return upper / letters.length;
}

export function decideReviewAutoModeration(input: AutoModerationInput): AutoModerationDecision {
  const text = `${input.title} ${input.body}`.trim();
  const reasons: string[] = [];
  if (!input.hasOwnership) reasons.push("ownership_not_verified");
  if (!input.nfcValidated) reasons.push("nfc_message_not_validated");
  if (input.body.trim().length < 20) reasons.push("body_too_short_for_auto_publish");
  if (URL_PATTERN.test(text)) reasons.push("contains_link");
  if (EMAIL_PATTERN.test(text)) reasons.push("contains_email");
  if (PHONE_PATTERN.test(text)) reasons.push("contains_phone");
  if (BLOCKED_PATTERN.test(text.normalize("NFC"))) reasons.push("contains_blocked_language");
  if (shoutingRatio(text) > 0.7) reasons.push("mostly_uppercase");
  if (/(.)\1{5,}/.test(text)) reasons.push("repeated_characters");
  const publish = reasons.length === 0;
  return { publish, moderationStatus: publish ? "approved" : "pending", visibility: publish ? "public" : "private", reasons };
}


export type ReviewerLevel = { key: "none" | "first" | "trusted" | "reference"; label: string; nextAt: number | null; nextLabel: string | null };

const REVIEWER_LEVELS = [
  { at: 1, key: "first", label: "Primera opinión verificada" },
  { at: 3, key: "trusted", label: "Voz confiable" },
  { at: 10, key: "reference", label: "Referente verificado" },
] as const;

/** Nivel de quien opina, según opiniones publicadas sobre unidades registradas a su nombre. No es una certificación. */
export function reviewerLevel(publishedOwnerReviews: number): ReviewerLevel {
  const count = Number.isSafeInteger(publishedOwnerReviews) && publishedOwnerReviews > 0 ? publishedOwnerReviews : 0;
  let current: ReviewerLevel = { key: "none", label: "Sin opiniones publicadas", nextAt: 1, nextLabel: REVIEWER_LEVELS[0].label };
  for (let index = 0; index < REVIEWER_LEVELS.length; index += 1) {
    const level = REVIEWER_LEVELS[index];
    if (count >= level.at) {
      const next = REVIEWER_LEVELS[index + 1];
      current = { key: level.key, label: level.label, nextAt: next ? next.at : null, nextLabel: next ? next.label : null };
    }
  }
  return current;
}

/** Enmascara el contacto: el ranking reconoce a la persona sin exponer su email o teléfono completo. */
export function maskReviewerContact(email: unknown, phone: unknown) {
  const mail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const at = mail.indexOf("@");
  if (at > 0) {
    const local = mail.slice(0, at);
    return `${local.slice(0, Math.min(2, local.length))}${"•".repeat(3)}@${mail.slice(at + 1)}`;
  }
  const digits = typeof phone === "string" ? phone.replace(/\D/g, "") : "";
  if (digits.length >= 6) return `•••• ${digits.slice(-3)}`;
  return "Titular verificado";
}

