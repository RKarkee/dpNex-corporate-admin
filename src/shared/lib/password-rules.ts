/**
 * The password policy as a live checklist, built from `GET /password-policy`:
 *
 *   data.password_policy = {
 *     min_length: 10, max_length: 20,
 *     requires_mixed_case, requires_numbers, requires_symbols,
 *     rules:    [{ key: "length" | "mixed_case" | "numbers" | "symbols" | "confirmed", text }],
 *     patterns: { lowercase: "\\p{Ll}", uppercase: "\\p{Lu}", number: "\\p{N}", symbol: "\\p{Z}|\\p{S}|\\p{P}" },
 *   }
 *
 * The checklist shows the server's own `rules[].text`, in its order, and tests
 * them with the server's own `patterns` (Unicode classes — a space counts as a
 * symbol). The server checks again on submit; its 422 texts are the truth.
 *
 * Until the policy has loaded, or if it cannot be read, the defaults below
 * (the same rules and texts the server ships with) apply.
 */
export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 20;

export interface PasswordRule {
  /** The server's rule key: length, mixed_case, numbers, symbols, confirmed. */
  id: string;
  /** The server's own sentence, e.g. "At least one number." */
  label: string;
  test: (value: string, confirmation?: string) => boolean;
  /** "confirmed" — only shown/checked where the confirmation field is known. */
  needsConfirmation?: boolean;
  /**
   * A rule the server lists that this screen cannot test (a key added on the
   * backend later, e.g. a leaked-password check). Shown as text, never blocks;
   * the server enforces it on submit.
   */
  informational?: boolean;
}

type Patterns = { lowercase: RegExp; uppercase: RegExp; number: RegExp; symbol: RegExp };

const DEFAULT_PATTERNS: Patterns = {
  lowercase: /\p{Ll}/u,
  uppercase: /\p{Lu}/u,
  number: /\p{N}/u,
  symbol: /\p{Z}|\p{S}|\p{P}/u,
};

/** Characters, not UTF-16 units — what the server's `mb_strlen` counts. */
const charCount = (value: string) => Array.from(value).length;

function lengthText(min: number, max: number | null): string {
  return max ? `Between ${min} and ${max} characters.` : `At least ${min} characters.`;
}

function makeRule(key: string, text: string, min: number, max: number | null, p: Patterns): PasswordRule | null {
  switch (key) {
    case "length":
      return {
        id: key,
        label: text,
        test: (v) => charCount(v) >= min && (max === null || charCount(v) <= max),
      };
    case "mixed_case":
      return { id: key, label: text, test: (v) => p.lowercase.test(v) && p.uppercase.test(v) };
    case "numbers":
      return { id: key, label: text, test: (v) => p.number.test(v) };
    case "symbols":
      return { id: key, label: text, test: (v) => p.symbol.test(v) };
    case "confirmed":
      return {
        id: key,
        label: text,
        needsConfirmation: true,
        test: (v, c) => c === undefined || (v.length > 0 && v === c),
      };
    default:
      // A rule this screen does not know how to test: still shown, in the
      // server's words, so a new backend rule appears without a code change.
      return { id: key, label: text, informational: true, test: () => true };
  }
}

const DEFAULT_TEXTS: Array<[string, string]> = [
  ["length", lengthText(PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH)],
  ["mixed_case", "At least one uppercase and one lowercase letter."],
  ["numbers", "At least one number."],
  ["symbols", "At least one symbol, such as ! @ # or a space."],
  ["confirmed", "Typed twice, the same both times."],
];

export const PASSWORD_RULES: PasswordRule[] = DEFAULT_TEXTS.map(
  ([key, text]) => makeRule(key, text, PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH, DEFAULT_PATTERNS)!,
);
/** Same list, under the name the corporate portal uses. */
export const DEFAULT_PASSWORD_RULES = PASSWORD_RULES;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function compile(source: unknown, fallback: RegExp): RegExp {
  if (typeof source !== "string" || !source) return fallback;
  try {
    return new RegExp(source, "u");
  } catch {
    return fallback;
  }
}

/**
 * Builds the rules from the `/password-policy` answer. Accepts the body at any
 * depth (`{ data: { password_policy } }`, `{ password_policy }` or the policy
 * itself) so a client that already peeled the envelope works too.
 */
export function buildPasswordRules(answer: unknown): PasswordRule[] {
  let policy: unknown = answer;
  if (isRecord(policy) && isRecord(policy.data)) policy = policy.data;
  if (isRecord(policy) && isRecord(policy.password_policy)) policy = policy.password_policy;
  if (!isRecord(policy)) return PASSWORD_RULES;

  const minRaw = Number(policy.min_length);
  const min = Number.isFinite(minRaw) && minRaw > 0 ? Math.floor(minRaw) : PASSWORD_MIN_LENGTH;
  const maxRaw = Number(policy.max_length);
  const max = Number.isFinite(maxRaw) && maxRaw >= min ? Math.floor(maxRaw) : null;

  const raw = isRecord(policy.patterns) ? policy.patterns : {};
  const patterns: Patterns = {
    lowercase: compile(raw.lowercase, DEFAULT_PATTERNS.lowercase),
    uppercase: compile(raw.uppercase, DEFAULT_PATTERNS.uppercase),
    number: compile(raw.number, DEFAULT_PATTERNS.number),
    symbol: compile(raw.symbol, DEFAULT_PATTERNS.symbol),
  };

  // The server's own list, texts and order.
  if (Array.isArray(policy.rules) && policy.rules.length) {
    const built = policy.rules
      .filter(isRecord)
      .map((rule) =>
        typeof rule.key === "string"
          ? makeRule(rule.key, typeof rule.text === "string" && rule.text ? rule.text : rule.key, min, max, patterns)
          : null,
      )
      .filter((rule): rule is PasswordRule => rule !== null);
    if (built.length) return built;
  }

  // No `rules` list: build it from the flags, with the default texts.
  const on = (flag: unknown) => flag !== false;
  const texts = new Map(DEFAULT_TEXTS);
  return [
    makeRule("length", lengthText(min, max), min, max, patterns)!,
    ...(on(policy.requires_mixed_case) ? [makeRule("mixed_case", texts.get("mixed_case")!, min, max, patterns)!] : []),
    ...(on(policy.requires_numbers) ? [makeRule("numbers", texts.get("numbers")!, min, max, patterns)!] : []),
    ...(on(policy.requires_symbols) ? [makeRule("symbols", texts.get("symbols")!, min, max, patterns)!] : []),
    ...(on(policy.confirmation_required) ? [makeRule("confirmed", texts.get("confirmed")!, min, max, patterns)!] : []),
  ];
}

/** The rules a screen can show: "confirmed" only where the confirmation is known. */
export function visibleRules(rules: PasswordRule[], confirmation?: string): PasswordRule[] {
  return confirmation === undefined ? rules.filter((rule) => !rule.needsConfirmation) : rules;
}

/**
 * "The password still needs: at least one number; at least one symbol, such
 * as ! @ # or a space." — or null when it passes. The confirmation is checked
 * by its own field, so "confirmed" is left out unless it is passed.
 */
export function missingRulesText(rules: PasswordRule[], value: string, confirmation?: string): string | null {
  const missing = visibleRules(rules, confirmation).filter(
    (rule) => !rule.informational && !rule.test(value, confirmation),
  );
  if (!missing.length) return null;
  const parts = missing.map((rule) => {
    const text = rule.label.trim().replace(/\.$/, "");
    return text.charAt(0).toLowerCase() + text.slice(1);
  });
  return `The password still needs: ${parts.join("; ")}.`;
}
