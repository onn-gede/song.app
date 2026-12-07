import Link from "next/link";

export function GuestLibraryEntry() {
  return (
    <Link className="welcome-guest-card" href="/biblioteca" prefetch={false}>
      <span className="welcome-guest-icon" aria-hidden="true">
        ♪
      </span>
      <span>
        <strong>Descoperă biblioteca de cântări</strong>
        <small>Caută titluri, numere și versuri din toate colecțiile active.</small>
        <span className="welcome-guest-action">
          Intră fără cont <span aria-hidden="true">→</span>
        </span>
      </span>
    </Link>
  );
}
