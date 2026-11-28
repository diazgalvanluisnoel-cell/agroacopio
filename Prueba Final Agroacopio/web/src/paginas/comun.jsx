import { useState } from "react"
import { pb, mensajeError } from "../pb.js"

// Botón de borrar: el servidor lo impide si hay registros asociados.
export function Borrar({ coleccion, registro }) {
  const [ocupado, setOcupado] = useState(false)
  async function borrar() {
    if (!window.confirm(`¿Borrar "${registro.nombre}"?`)) return
    setOcupado(true)
    try {
      await pb.collection(coleccion).delete(registro.id)
      window.location.hash = window.location.hash.split("/").slice(0, 2).join("/")
    } catch (err) {
      window.alert(mensajeError(err))
    } finally {
      setOcupado(false)
    }
  }
  return <button type="button" className="peligro" disabled={ocupado} onClick={borrar}>Borrar</button>
}
