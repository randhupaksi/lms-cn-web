const draftPrefix = "lms-cn:session-draft:v1:";
const draftMaxAgeMs = 7 * 24 * 60 * 60 * 1000;

export type SessionDraftKind = "assignment" | "practice";

export function sessionDraftKey(
  kind: SessionDraftKind,
  userId: string | undefined,
  ...scope: string[]
) {
  if (!userId || scope.some((part) => !part)) return "";
  return `${draftPrefix}${kind}:${encodeURIComponent(userId)}:${scope
    .map((part) => encodeURIComponent(part))
    .join(":")}`;
}

type StoredDraft<T> = {
  version: 1;
  savedAt: number;
  value: T;
};

export function readSessionDraft<T>(key: string): T | null {
  if (!key || typeof window === "undefined") return null;

  try {
    const serialized = window.sessionStorage.getItem(key);
    if (!serialized) return null;

    const parsed = JSON.parse(serialized) as Partial<StoredDraft<T>>;
    const age = Date.now() - Number(parsed.savedAt);
    if (
      parsed.version !== 1 ||
      !Number.isFinite(parsed.savedAt) ||
      age < 0 ||
      age > draftMaxAgeMs ||
      !("value" in parsed)
    ) {
      window.sessionStorage.removeItem(key);
      return null;
    }

    return parsed.value as T;
  } catch {
    return null;
  }
}

export function writeSessionDraft<T>(key: string, value: T) {
  if (!key || typeof window === "undefined") return false;

  try {
    const record: StoredDraft<T> = {
      version: 1,
      savedAt: Date.now(),
      value,
    };
    window.sessionStorage.setItem(key, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export function removeSessionDraft(key: string) {
  if (!key || typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Storage may be unavailable in privacy-restricted browser contexts.
  }
}

export function clearSessionDrafts() {
  if (typeof window === "undefined") return;
  try {
    for (let index = window.sessionStorage.length - 1; index >= 0; index -= 1) {
      const key = window.sessionStorage.key(index);
      if (key?.startsWith(draftPrefix)) window.sessionStorage.removeItem(key);
    }
  } catch {
    // Storage may be unavailable in privacy-restricted browser contexts.
  }
}

export function clearSessionDraftsExceptUser(userId: string) {
  if (typeof window === "undefined") return;
  const retainedUser = encodeURIComponent(userId);
  try {
    for (let index = window.sessionStorage.length - 1; index >= 0; index -= 1) {
      const key = window.sessionStorage.key(index);
      if (!key?.startsWith(draftPrefix)) continue;
      const [kind, scopedUser] = key.slice(draftPrefix.length).split(":", 2);
      if (!kind || scopedUser !== retainedUser) {
        window.sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Storage may be unavailable in privacy-restricted browser contexts.
  }
}
