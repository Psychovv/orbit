/** Baixa um texto como arquivo, sem passar pelo servidor. */
export function downloadText(filename: string, content: string, type = "text/plain;charset=utf-8"): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Dá tempo ao navegador de começar o download antes de liberar o blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
