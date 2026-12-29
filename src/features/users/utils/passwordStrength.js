/**
 * Shared password policy validator, 5-tier strength evaluator, and generator
 * matching backend createUserSchema / changePasswordSchema rules.
 */

const SPECIAL_OR_DIGIT_REGEX = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/;
const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/;

export function evaluatePasswordStrength(password = "") {
  const pwd = String(password || "");
  const hasMinLength = pwd.length >= 8;
  const hasUpper = /[A-Z]/.test(pwd);
  const hasLower = /[a-z]/.test(pwd);
  const hasNumber = /[0-9]/.test(pwd);
  const hasSpecial = SPECIAL_CHAR_REGEX.test(pwd);
  const hasNumberOrSpecial = SPECIAL_OR_DIGIT_REGEX.test(pwd);
  const hasLongLength = pwd.length >= 12;

  const rules = [
    { key: "len", label: "8+ chars", met: hasMinLength, required: true },
    { key: "upper", label: "Uppercase (A-Z)", met: hasUpper, required: true },
    { key: "lower", label: "Lowercase (a-z)", met: hasLower, required: true },
    { key: "numSym", label: "Number / Symbol", met: hasNumberOrSpecial, required: true },
    { key: "bonus", label: "12+ or Symbol", met: hasSpecial && (hasLongLength || hasNumber), required: false },
  ];

  let score = 0;
  if (pwd.length > 0) {
    if (hasMinLength) score += 1;
    if (hasUpper) score += 1;
    if (hasLower) score += 1;
    if (hasNumberOrSpecial) score += 1;
    if (hasMinLength && hasUpper && hasLower && hasNumber && (hasSpecial || hasLongLength)) {
      score += 1;
    }
  }

  let level = {
    label: "Empty",
    badgeClass: "bg-base-200 text-base-content/55 border-base-300",
    barColor: "bg-base-300",
    textColor: "text-base-content/55",
  };

  if (score === 1) {
    level = {
      label: "Very Weak",
      badgeClass: "bg-rose-500/12 text-rose-600 border-rose-500/25",
      barColor: "bg-rose-500",
      textColor: "text-rose-600",
    };
  } else if (score === 2) {
    level = {
      label: "Weak",
      badgeClass: "bg-orange-500/12 text-orange-600 border-orange-500/25",
      barColor: "bg-orange-500",
      textColor: "text-orange-600",
    };
  } else if (score === 3) {
    level = {
      label: "Fair",
      badgeClass: "bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25",
      barColor: "bg-amber-500",
      textColor: "text-amber-600",
    };
  } else if (score === 4) {
    level = {
      label: "Strong",
      badgeClass: "bg-sky-500/12 text-sky-600 border-sky-500/25",
      barColor: "bg-sky-500",
      textColor: "text-sky-600",
    };
  } else if (score === 5) {
    level = {
      label: "Very Strong",
      badgeClass: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
      barColor: "bg-emerald-500",
      textColor: "text-emerald-600",
    };
  }

  const meetsPolicy = hasMinLength && hasUpper && hasLower && hasNumberOrSpecial;

  return {
    score,
    maxScore: 5,
    rules,
    meetsPolicy,
    ...level,
  };
}

export function validatePasswordPolicy(password = "") {
  if (!password) return "Password is required.";
  if (password.length < 8) return "Password must be at least 8 characters long.";
  if (!/[A-Z]/.test(password)) return "Must contain at least one uppercase letter.";
  if (!/[a-z]/.test(password)) return "Must contain at least one lowercase letter.";
  if (!SPECIAL_OR_DIGIT_REGEX.test(password)) {
    return "Must contain at least one number or special character.";
  }
  return "";
}

/**
 * Generates an unambiguous 12-character strong password satisfying every security rule.
 */
export function generateStrongPassword(length = 12) {
  const uppers = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lowers = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "@#$%&*!?";
  const all = `${uppers}${lowers}${digits}${symbols}`;

  const pickRandom = (charset) => {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return charset[arr[0] % charset.length];
  };

  const chars = [
    pickRandom(uppers),
    pickRandom(lowers),
    pickRandom(digits),
    pickRandom(symbols),
  ];

  for (let i = chars.length; i < Math.max(8, length); i += 1) {
    chars.push(pickRandom(all));
  }

  // Fisher-Yates shuffle with CSPRNG
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    const j = arr[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join("");
}
