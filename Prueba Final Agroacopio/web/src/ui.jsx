import { useState } from "react"
import { mensajeError } from "./pb.js"
import { NOMBRE_ESTADO, kg, verDia } from "./calculos.js"

export const Estado = ({ estado }) => <span className={`etiqueta ${estado}`}>{NOMBRE_ESTADO[estado]}</span>

export function Vence({ lote }) {
  if (!lote.vence) return "—"
  const d = lote.diasRestantes
  const aviso = lote.vencido ? "vencido" : d === 0 ? "vence hoy" : d <= 2 ? `en ${d} día(s)` : ""
  return (
    <>
      {verDia(lote.vence)}{" "}
      {aviso && <span className={`etiqueta ${lote.vencido ? "rechazado" : "recibido"}`}>{aviso}</span>}
    </>
  )
}

export function Tabla({ columnas, filas, vacio = "No hay registros." }) {
  if (!filas.length) return <p className="vacio">{vacio}</p>
  return (
    <div className="tabla">
      <table>
        <thead><tr>{columnas.map((c) => <th key={c[0]}>{c[0]}</th>)}</tr></thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.id}>{columnas.map((c) => <td key={c[0]}>{c[1](f)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export const EnlaceLote = ({ lote }) =>
  lote ? <a href={`#/lotes/${lote.id}`}>{lote.codigo}</a> : "—"

// Formulario que bloquea el doble envío y muestra el error del servidor.
export function Formulario({ titulo, boton, alEnviar, children, extra }) {
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState("")
  const [ok, setOk] = useState("")

  async function enviar(ev) {
    ev.preventDefault()
    const form = ev.currentTarget
    setOcupado(true)
    setError("")
    setOk("")
    try {
      const mensaje = await alEnviar(Object.fromEntries(new FormData(form)))
      form.reset()
      setOk(mensaje || "Guardado.")
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <form className="tarjeta formulario" onSubmit={enviar}>
      {titulo && <h3>{titulo}</h3>}
      <div className="campos">
        {children}
        <button disabled={ocupado}>{ocupado ? "Enviando…" : boton}</button>
        {extra}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {ok && <p className="exito" role="status">{ok}</p>}
    </form>
  )
}

export function Campo({ etiqueta, children, ...props }) {
  return (
    <label>
      <span>{etiqueta}</span>
      {children || <input required {...props} />}
    </label>
  )
}

export function Selector({ etiqueta, name, opciones, ...props }) {
  return (
    <label>
      <span>{etiqueta}</span>
      <select name={name} required defaultValue="" {...props}>
        <option value="" disabled>Seleccione…</option>
        {opciones.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
      </select>
    </label>
  )
}

export const Dato = ({ titulo, children }) => (
  <div className="tarjeta dato"><span>{titulo}</span><strong>{children}</strong></div>
)

export const columnasStock = [
  ["Lote", (l) => <EnlaceLote lote={l} />],
  ["Producto", (l) => l.nombreProducto],
  ["Productor", (l) => l.nombreProductor],
  ["Calidad", (l) => l.calidad],
  ["Existencia", (l) => kg(l.existencia)],
  ["Vence", (l) => <Vence lote={l} />],
]
