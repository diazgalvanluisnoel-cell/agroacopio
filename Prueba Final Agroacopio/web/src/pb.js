import PocketBase from "pocketbase"

export const pb = new PocketBase(import.meta.env.VITE_PB_URL || "http://127.0.0.1:8090")
// Sin esto el SDK cancela peticiones iguales que se solapan al recargar datos.
pb.autoCancellation(false)

export function mensajeError(err) {
  if (err?.status === 0) return "No se pudo conectar con el servidor. Compruebe que PocketBase está encendido."
  const campos = Object.entries(err?.response?.data || {})
    .map(([campo, d]) => `${campo}: ${d.message}`)
  return [err?.response?.message || err?.message || "Error desconocido", ...campos].join(" · ")
}
