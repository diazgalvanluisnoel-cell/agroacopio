import { pb } from "../pb.js"
import { kg, verFecha } from "../calculos.js"
import { Campo, Dato, EnlaceLote, Formulario, Tabla } from "../ui.jsx"
import { Borrar } from "./comun.jsx"

const Campos = ({ valor = {} }) => (
  <>
    <Campo etiqueta="Nombre" name="nombre" defaultValue={valor.nombre} />
    <Campo etiqueta="Dirección (opcional)" name="direccion" defaultValue={valor.direccion} required={false} />
  </>
)

export default function Puntos({ datos }) {
  return (
    <>
      <h1>Puntos de venta</h1>
      <Formulario titulo="Nuevo punto de venta" boton="Añadir" alEnviar={async (v) => {
        await pb.collection("puntos_venta").create(v)
      }}>
        <Campos />
      </Formulario>
      <Tabla filas={datos.puntos_venta} columnas={[
        ["Nombre", (p) => <a href={`#/puntos/${p.id}`}>{p.nombre}</a>],
        ["Dirección", (p) => p.direccion || "—"],
        ["", (p) => <Borrar coleccion="puntos_venta" registro={p} />],
      ]} />
    </>
  )
}

export function PuntoDetalle({ datos, id }) {
  const p = datos.puntos_venta.find((x) => x.id === id)
  if (!p) return <p>No se encontró el punto de venta.</p>
  const despachos = datos.despachos.filter((d) => d.punto_venta === id)
  const total = despachos.reduce((s, d) => s + Math.round(d.kilos * 100), 0) / 100

  return (
    <>
      <h1>{p.nombre}</h1>
      <p>{p.direccion}</p>
      <div className="rejilla"><Dato titulo="Kilos recibidos">{kg(total)}</Dato></div>
      <h2>Historial de despachos</h2>
      <Tabla filas={despachos} columnas={[
        ["Fecha", (d) => verFecha(d.fecha)],
        ["Lote", (d) => <EnlaceLote lote={d.lote_} />],
        ["Producto", (d) => d.lote_?.nombreProducto],
        ["Kilos", (d) => kg(d.kilos)],
      ]} />
      <details>
        <summary>Editar punto de venta</summary>
        <Formulario boton="Guardar cambios" alEnviar={async (v) => {
          await pb.collection("puntos_venta").update(id, v)
        }}>
          <Campos valor={p} />
        </Formulario>
      </details>
    </>
  )
}
