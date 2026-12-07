import { createHash } from "node:crypto";
export function publicProgramVersion(data: unknown) {
  if (data && typeof data === "object" && "version_v114" in data && typeof data.version_v114 === "string")
    return data.version_v114;
  return createHash("sha256").update(JSON.stringify(data)).digest("hex");
}
