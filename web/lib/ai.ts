// Vercel AI Gateway (auth OIDC automatique sur Vercel, `vercel env pull` en local).
// Modèle principal configurable ; si le compte Gateway n'y a pas accès (free tier),
// on bascule sur un modèle de repli et on renvoie au client le modèle réellement utilisé.
export const MODELS = [
  process.env.AI_MODEL || "anthropic/claude-sonnet-5.5",
  process.env.AI_FALLBACK_MODEL || "google/gemini-2.5-flash",
];

export async function withModel<T>(run: (model: string) => Promise<T>): Promise<{ result: T; model: string }> {
  let last: unknown;
  for (const model of MODELS) {
    try {
      return { result: await run(model), model };
    } catch (e) {
      last = e;
      const msg = (e as Error).message || "";
      if (!/free tier|credit|not have access|no such model|not found/i.test(msg)) throw e;
    }
  }
  throw last;
}
