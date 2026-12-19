// Vercel AI Gateway (auth OIDC automatique sur Vercel, `vercel env pull` en local).
// Modèle principal configurable (AI_MODEL). Si le compte Gateway n'y a pas accès (free tier)
// ou si un modèle atteint sa limite de débit (free tier : 5 requêtes/min par modèle),
// on passe au suivant ; le modèle réellement utilisé est renvoyé et affiché à l'utilisateur.
export const MODELS = [
  process.env.AI_MODEL || "anthropic/claude-sonnet-5.5",
  ...(process.env.AI_FALLBACK_MODELS || "google/gemini-2.5-flash,openai/gpt-4.1-mini,openai/gpt-5-mini,google/gemini-2.5-flash-lite").split(","),
];

// Modèles temporairement écartés (accès refusé ou limite de débit) : modèle → timestamp de fin.
const enPause = new Map<string, number>();

function pause(model: string, msg: string) {
  if (/free tier|not have access|credit/i.test(msg)) enPause.set(model, Date.now() + 30 * 60_000);
  else {
    const s = Number(/retry after (\d+)\s*s/i.exec(msg)?.[1] ?? 60);
    enPause.set(model, Date.now() + s * 1000);
  }
}

const basculer = (msg: string) => /free tier|credit|not have access|no such model|not found|rate limit|too many requests|429/i.test(msg);

export async function withModel<T>(run: (model: string) => Promise<T>): Promise<{ result: T; model: string }> {
  const now = Date.now();
  const dispo = MODELS.filter((m) => (enPause.get(m) ?? 0) <= now);
  const ordre = dispo.length ? dispo : [...MODELS].sort((a, b) => (enPause.get(a) ?? 0) - (enPause.get(b) ?? 0)).slice(0, 1);
  let last: unknown;
  for (const model of ordre) {
    try {
      return { result: await run(model), model };
    } catch (e) {
      last = e;
      const msg = (e as Error).message || "";
      if (!basculer(msg)) throw e;
      pause(model, msg);
    }
  }
  throw last;
}
