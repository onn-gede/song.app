import { notFound } from "next/navigation";
import { createPublicClient } from "@/lib/supabase/public";
import { isUUID, safeGuestReturn, type GuestSong } from "@/lib/guest-library";
import { GuestSongView } from "@/components/GuestSongView";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isUUID(id)) notFound();
  const { data, error } = await createPublicClient().rpc("guest_song_v115", { p_song: id });
  if (error) throw Error("Cântarea nu poate fi încărcată momentan.");
  if (!data) notFound();
  return (
    <GuestSongView
      song={data as GuestSong & { sections: string[]; lyrics: string | null }}
      backHref={safeGuestReturn(query.returnTo)}
    />
  );
}
