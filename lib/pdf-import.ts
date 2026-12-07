import { spawn } from "node:child_process";
export async function boundedPdfText(buffer: Buffer): Promise<{ text: string; pages: number }> {
  if (buffer.byteLength > 25 * 1024 * 1024) throw new Error("PDF-ul depășește 25 MB.");
  return new Promise((resolve, reject) => {
    // Native PDF/canvas failures must not terminate the server process. A separate
    // process also lets cleanup finish before reporting success (important on Windows).
    const child = spawn(
      process.execPath,
      [
        "--max-old-space-size=128",
        "--max-semi-space-size=32",
        "--stack-size=4096",
        "-e",
        `
      process.once('message', async (input)=>{
        let parser, reply;
        try {
          const modulePath=require('node:module').createRequire(require('node:path').join(input.projectRoot,'package.json')).resolve('pdf-parse');
          const {PDFParse}=require(modulePath);
          parser=new PDFParse({data:new Uint8Array(input.bytes)});
          const info=await parser.getInfo();
          if(info.total>200) throw Error('PDF-ul are prea multe pagini (maximum 200).');
          const result=await parser.getText({first:200});
          if(result.text.length>1000000) throw Error('PDF-ul conține prea mult text.');
          reply={text:result.text,pages:info.total};
        } catch(e) { reply={error:e.message||'PDF invalid.'}; }
        finally {
          try { if(parser) await parser.destroy(); }
          catch { reply={error:'Închiderea procesării PDF nu a reușit.'}; }
        }
        process.send(reply, ()=>process.disconnect());
      });`,
      ],
      {
        windowsHide: true,
        stdio: ["ignore", "ignore", "ignore", "ipc"],
        serialization: "advanced",
      },
    );
    let settled = false;
    let reply: { text: string; pages: number } | { error: string } | undefined;
    const finish = (error?: Error, value?: { text: string; pages: number }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) child.kill();
      if (error) reject(error);
      else resolve(value!);
    };
    const timer = setTimeout(
      () => finish(new Error("Extragerea PDF a depășit 15 secunde. Împarte documentul.")),
      15000,
    );
    child.on("message", (value: typeof reply) => {
      reply = value;
    });
    child.on("error", (error) => finish(error));
    child.on("exit", (code, signal) => {
      if (settled) return;
      if (code !== 0 || !reply)
        finish(new Error(`Procesarea PDF s-a oprit (cod ${code ?? signal ?? "necunoscut"}).`));
      else if ("error" in reply) finish(new Error(reply.error));
      else finish(undefined, reply);
    });
    child.send({ projectRoot: process.cwd(), bytes: buffer }, (error) => {
      if (error) finish(error);
    });
  });
}
