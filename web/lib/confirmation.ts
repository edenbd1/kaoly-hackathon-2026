// Règle de facturation des pièces dictées : une pièce n'est facturée que si sa référence existe au catalogue
// ET a été dite par le technicien, ou est la pièce attendue de ce retour. Une référence seulement déduite
// d'une description reste une suggestion « à confirmer », non facturée.
const norm = (x: string) => x.toUpperCase().replace(/[^A-Z0-9]/g, "");

export function confirmerPieces<P extends { ref: string }>(pieces: P[], note: string, catalogue: { has(ref: string): boolean }, pieceAttendue?: string | null) {
  const dite = norm(note);
  return pieces.map((p) => {
    const ref = p.ref.trim().toUpperCase();
    const confirmee = !!ref && catalogue.has(ref) && (dite.includes(norm(ref)) || ref === pieceAttendue);
    return { ...p, ref, confirmee };
  });
}
