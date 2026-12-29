// Reads a .txt or a text PDF. Scanned PDFs have no text inside, so they are refused with a clear message.
const CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
export async function readFile(file) {
  if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) return file.text();
  let lib;
  try { lib = await import(/* @vite-ignore */ CDN + 'pdf.min.mjs'); } catch { throw new Error('The PDF reader could not load. Check the internet, or copy the text and paste it.'); }
  lib.GlobalWorkerOptions.workerSrc = CDN + 'pdf.worker.min.mjs';
  const pdf = await lib.getDocument({ data: await file.arrayBuffer() }).promise; let out = '';
  for (let n = 1; n <= pdf.numPages; n++) {
    const c = await (await pdf.getPage(n)).getTextContent(); let y = null;
    c.items.forEach(i => { if (!i.str) return; const ny = i.transform[5]; out += (y !== null && Math.abs(ny - y) > 3 ? '\n' : y === null ? '' : ' ') + i.str; y = ny; }); out += '\n';
  }
  if (out.replace(/\s/g, '').length < 150 * Math.min(1, pdf.numPages)) throw new Error('This PDF is a scan, so it has no text to read. Ask Claude to read it, or paste the text.');
  return out;
}
