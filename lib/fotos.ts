// Comprime una foto en el navegador antes de subirla:
// lado mayor de 1600 px y JPEG de ~300 KB como máximo.
const LADO_MAX = 1600;
const PESO_MAX = 300 * 1024;

function cargarImagen(file: File): Promise<HTMLImageElement> {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      ok(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      mal(new Error("No se pudo leer la imagen"));
    };
    img.src = url;
  });
}

function aBlob(canvas: HTMLCanvasElement, calidad: number): Promise<Blob> {
  return new Promise((ok, mal) => canvas.toBlob((b) => (b ? ok(b) : mal(new Error("No se pudo comprimir"))), "image/jpeg", calidad));
}

export async function comprimirFoto(file: File): Promise<Blob> {
  const img = await cargarImagen(file);
  let escala = Math.min(1, LADO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
  let calidad = 0.8;
  for (let intento = 0; intento < 6; intento++) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * escala);
    canvas.height = Math.round(img.naturalHeight * escala);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await aBlob(canvas, calidad);
    if (blob.size <= PESO_MAX) return blob;
    // Primero baja la calidad, después el tamaño
    if (calidad > 0.6) calidad -= 0.1;
    else escala *= 0.8;
  }
  throw new Error("No se pudo achicar la foto");
}
