/** Aperçu gris pendant le chargement : la touche a bien été prise en compte. */
export default function Loading() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4 pt-6">
      <div className="wait h-9 w-1/2 rounded-xl bg-sand" />
      <div className="wait h-36 rounded-[20px] bg-sand" />
      {[0, 1, 2].map((i) => <div key={i} className="wait h-20 rounded-[18px] bg-sand" />)}
    </div>
  );
}
