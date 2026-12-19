// Titres centrés à la Noya : petite étiquette mono, grand titre serré, sous-titre doux.
export function EnTete({ chip, titre, sous, children }: { chip?: React.ReactNode; titre: React.ReactNode; sous?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mx-auto grid max-w-3xl justify-items-center gap-4 pb-10 pt-6 text-center sm:pt-10">
      {chip && <span className="chip">{chip}</span>}
      <h1 className="display text-[clamp(2.3rem,1.4rem+3.4vw,3.8rem)] leading-[1.02]">{titre}</h1>
      {sous && <p className="lead max-w-[36em]">{sous}</p>}
      {children && <div className="no-print flex flex-wrap justify-center gap-2">{children}</div>}
    </header>
  );
}

export function TitreSection({ titre, sous, id }: { titre: React.ReactNode; sous?: React.ReactNode; id?: string }) {
  return (
    <div id={id} className="mx-auto mb-8 grid max-w-2xl scroll-mt-24 justify-items-center gap-3 text-center">
      <h2 className="display text-[clamp(1.7rem,1.2rem+1.8vw,2.6rem)] leading-[1.06]">{titre}</h2>
      {sous && <p className="text-[1.05rem] leading-relaxed text-muted">{sous}</p>}
    </div>
  );
}
