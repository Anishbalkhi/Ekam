"use client";

/*
  The small "Hide" button on a room's card in section 1. It folds every room's
  card down to its title, so the room can be seen, and "Show details" brings
  them back. The choice is kept on the section (data-cards="min"), so it holds
  from room to room.
*/
export default function CardFold({ className }: { className?: string }) {
  function toggle(ev: React.MouseEvent<HTMLButtonElement>) {
    const section = ev.currentTarget.closest("section");
    if (!section) return;
    const fold = section.dataset.cards !== "min";
    if (fold) section.dataset.cards = "min";
    else delete section.dataset.cards;
    section.querySelectorAll("[data-fold]").forEach((b) => b.setAttribute("aria-expanded", String(!fold)));
  }

  return (
    <button type="button" className={className} data-fold="" aria-expanded="true" onClick={toggle}>
      <span>Hide</span>
      <b>Show details</b>
    </button>
  );
}
