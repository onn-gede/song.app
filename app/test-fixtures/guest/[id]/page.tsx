import { notFound } from "next/navigation";
import { GuestSongView } from "@/components/GuestSongView";
export default async function Page() {
  if (process.env.NODE_ENV !== "development" || process.env.SONGAPP_E2E_FIXTURES !== "1") notFound();
  return (
    <GuestSongView
      song={{
        id: "11111111-1111-4111-8111-111111111111",
        title: "Har și pace",
        sources: [{ collection_id: "tineri", collection: "Cântări tineri", number: "510" }],
        sections: ["Domnului Îi cântăm\nHar și pace primim"],
        lyrics: null,
      }}
      backHref="/test-fixtures/guest"
    />
  );
}
