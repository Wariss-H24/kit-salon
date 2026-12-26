/** Aperçu gris pendant la lecture des créneaux : la page s'ouvre dès le toucher. */
export default function Loading() {
  return (
    <div aria-hidden="true" className="wrap flex w-full flex-col gap-4 pt-6 md:pt-12">
      <div className="wait h-10 w-2/3 rounded-xl bg-sand md:h-16 md:w-1/3" />
      {[0, 1, 2, 3].map((i) => <div key={i} className="wait h-24 rounded-[20px] bg-sand" />)}
    </div>
  );
}
