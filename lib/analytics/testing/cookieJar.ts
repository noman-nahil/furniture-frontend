/**
 * Test double for `document` whose `cookie` behaves like a browser's:
 * reading returns "a=1; b=2", assigning "name=value; attrs" sets one cookie,
 * and Max-Age=0 deletes it. A plain `{ cookie: "…" }` stub would instead
 * overwrite every cookie on the first write.
 */
export function cookieJar(initial = ""): { cookie: string } {
  const jar = new Map<string, string>();
  for (const part of initial.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) jar.set(trimmed.slice(0, eq), trimmed.slice(eq + 1));
  }

  return {
    get cookie() {
      return Array.from(jar, ([k, v]) => `${k}=${v}`).join("; ");
    },
    set cookie(assignment: string) {
      const [pair, ...attrs] = assignment.split(";");
      const eq = pair.indexOf("=");
      if (eq <= 0) return;
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      const expired = attrs.some((a) => /^\s*max-age=0\s*$/i.test(a));
      if (expired) jar.delete(name);
      else jar.set(name, value);
    },
  };
}
