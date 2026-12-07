import { requireProfile } from "@/lib/auth";
export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const params = new URL(request.url).searchParams;
  const id = params.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "ID invalid." }, { status: 400, headers });
  let context;
  try {
    context = await requireProfile();
  } catch {
    return Response.json({ error: "Acces interzis." }, { status: 403, headers });
  }
  const { supabase } = context;
  if (params.get("kind") === "meeting") {
    const { data, error } = await supabase.rpc("meeting_content_version_v114", { p_meeting: id });
    if (error) return Response.json({ error: "Verificarea a eșuat." }, { status: 503, headers });
    return Response.json(data ? { version: data } : { error: "Program indisponibil." }, {
      status: data ? 200 : 404,
      headers,
    });
  }
  const { data, error } = await supabase
    .from("songs")
    .select("content_revision_v114")
    .eq("id", id)
    .maybeSingle();
  if (error) return Response.json({ error: "Verificarea a eșuat." }, { status: 503, headers });
  return Response.json(
    data ? { version: String(data.content_revision_v114) } : { error: "Cântare indisponibilă." },
    { status: data ? 200 : 404, headers },
  );
}
