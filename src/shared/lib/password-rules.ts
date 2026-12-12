/**
 * The password policy as a live checklist.
 *
 * The server is the authority — `GET /password-policy` feeds these rules
 * (see `usePasswordRules`) and its 422 texts are shown as they come. The
 * defaults below are the backend's own defaults (config/password_reset.policy:
 * at least 10 characters, upper and lower case, a number and a symbol) and
 * apply until the policy has loaded, or if it cannot be read.
 */
export const DEFAULT_PASSWORD_MIN_LENGTH = 10;

export interface PasswordRule {
  id: "length" | "upper" | "lower" | "number" | "symbol";
  label: string;
  test: (value: string) => boolean;
}

const lengthRule = (min: number): PasswordRule => ({
  id: "length",
  label: `At least ${min} characters`,
  test: (value) => value.length >= min,
});

const upper: PasswordRule = { id: "upper", label: "One uppercase letter", test: (v) => /[A-Z]/.test(v) };
const lower: PasswordRule = { id: "lower", label: "One lowercase letter", test: (v) => /[a-z]/.test(v) };
const number: PasswordRule = { id: "number", label: "One number", test: (v) => /[0-9]/.test(v) };
const symbol: PasswordRule = { id: "symbol", label: "One symbol", test: (v) => /[^A-Za-z0-9\s]/.test(v) };

export const DEFAULT_PASSWORD_RULES: PasswordRule[] = [
  lengthRule(DEFAULT_PASSWORD_MIN_LENGTH),
  upper,
  lower,
  number,
  symbol,
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Builds the rules from the policy answer, read defensively (several key
 * spellings). Anything missing keeps the default, so an unexpected shape can
 * never make the checklist stricter or looser than the backend's defaults.
 */
export function buildPasswordRules(policy: unknown): PasswordRule[] {
  if (!isRecord(policy)) return DEFAULT_PASSWORD_RULES;
  const pick = (...keys: string[]) => keys.map((k) => policy[k]).find((v) => v !== undefined);
  const flag = (value: unknown, fallback: boolean) =>
    typeof value === "boolean"
      ? value
      : value === 1 || value === "1"
        ? true
        : value === 0 || value === "0"
          ? false
          : fallback;

  const minRaw = Number(pick("min_length", "minLength", "min", "length"));
  const min = Number.isFinite(minRaw) && minRaw > 0 ? Math.floor(minRaw) : DEFAULT_PASSWORD_MIN_LENGTH;
  const mixed = pick("mixed_case", "mixedCase");

  return [
    lengthRule(min),
    ...(flag(pick("uppercase", "require_uppercase") ?? mixed, true) ? [upper] : []),
    ...(flag(pick("lowercase", "require_lowercase") ?? mixed, true) ? [lower] : []),
    ...(flag(pick("numbers", "number", "digits", "require_numbers"), true) ? [number] : []),
    ...(flag(pick("symbols", "symbol", "require_symbols"), true) ? [symbol] : []),
  ];
}

export const meetsPasswordRules = (rules: PasswordRule[], value: string) =>
  rules.every((rule) => rule.test(value));

/** "The password still needs: one symbol, one number." — or null when it passes. */
export function missingRulesText(rules: PasswordRule[], value: string): string | null {
  const missing = rules.filter((rule) => !rule.test(value));
  if (!missing.length) return null;
  return `The password still needs: ${missing.map((r) => r.label.toLowerCase()).join(", ")}.`;
}
