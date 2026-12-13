import { readFile, mkdir, writeFile } from "node:fs/promises";
import JSZip from "jszip";
const zip = new JSZip();
const files = ["START-CONFIGURARE.cmd", "Configurare-Proiectie.ps1", "CITESTE-MAI-INTAI.txt"];
for (const name of files) {
  zip.file(name, await readFile(new URL(`../tools/projection-setup/${name}`, import.meta.url)), {
    date: new Date("2026-12-13T00:00:00Z"),
  });
}
const target = new URL("../public/downloads/SongApp-Proiectie-Windows.zip", import.meta.url);
await mkdir(new URL("../public/downloads/", import.meta.url), { recursive: true });
await writeFile(target, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
console.log("Pachet Windows de configurare proiecție generat.");
