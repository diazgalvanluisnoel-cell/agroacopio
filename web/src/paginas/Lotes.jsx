import { useState } from "react"
import { pb, mensajeError } from "../pb.js"
import { ESTADOS, NOMBRE_ESTADO, diaLocal, kg, verDia } from "../calculos.js"
import { Campo, EnlaceLote, Estado, Formulario, Selector, Tabla, Vence } from "../ui.jsx"

const normal = (t) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

export default function Lotes({ datos }) {
  const [f, setF] = useState({ estado: "", producto: "", productor: "", texto: "" })
  const cambiar = (campo) => (ev) => setF({ ...f, [campo]: ev.target.value })

  const filas = datos.lotes.filter((l) =>
    (!f.estado || l.estado === f.estado) &&
    (!f.producto || l.producto === f.producto) &&
    (!f.productor || l.productor === f.productor) &&
    normal(`${l.codigo} ${l.nombreProductor} ${l.nombreProducto}`).includes(normal(f.texto.trim())))

  // Lote sin aviso: nace anunciado y en seguida pasa a recibido.
  async function registrar(v) {
    const bruto = Number(v.bruto)
    const tara = Number(v.tara)
    if (!(bruto > tara)) throw new Error("El peso neto (bruto menos recipiente) debe ser mayor que cero")
    const lote = await pb.collection("lotes").create({
      productor: v.productor, producto: v.producto,
      cantidad_estimada: Number((bruto - tara).toFixed(2)), fecha_prevista: diaLocal(),
    })
    try {
      await pb.collection("lotes").update(lote.id, { estado: "recibido", peso_bruto: bruto, peso_recipiente: tara })
    } catch (err) {
      throw new Error(`El lote ${lote.codigo} quedó anunciado, sin pesar: ${mensajeError(err)}`)
    }
    return `Lote ${lote.codigo} recibido.`
  }

  const opciones = (lista) => lista.map((x) => [x.id, x.nombre])

  return (
    <>
      <h1>Lotes</h1>
      <details>
        <summary>Registrar un lote que llega sin aviso</summary>
        <Formulario boton="Registrar y recibir" alEnviar={registrar}>
          <Selector etiqueta="Productor" name="productor" opciones={opciones(datos.productores)} />
          <Selector etiqueta="Producto" name="producto" opciones={opciones(datos.productos)} />
          <Campo etiqueta="Peso bruto (kg)" name="bruto" type="number" step="0.01" min="0.01" />
          <Campo etiqueta="Peso del recipiente (kg)" name="tara" type="number" step="0.01" min="0" />
        </Formulario>
      </details>

      <div className="campos filtros">
        <Campo etiqueta="Buscar">
          <input value={f.texto} onChange={cambiar("texto")} placeholder="Código o nombre" />
        </Campo>
        {[
          ["Etapa", "estado", ESTADOS.map((e) => [e, NOMBRE_ESTADO[e]])],
          ["Producto", "producto", opciones(datos.productos)],
          ["Productor", "productor", opciones(datos.productores)],
        ].map(([etiqueta, campo, lista]) => (
          <Campo key={campo} etiqueta={etiqueta}>
            <select value={f[campo]} onChange={cambiar(campo)}>
              <option value="">Todos</option>
              {lista.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </Campo>
        ))}
      </div>

      <Tabla filas={filas} vacio="Ningún lote coincide con los filtros." columnas={[
        ["Código", (l) => <EnlaceLote lote={l} />],
        ["Productor", (l) => l.nombreProductor],
        ["Producto", (l) => l.nombreProducto],
        ["Etapa", (l) => <Estado estado={l.estado} />],
        ["Llegada prevista", (l) => verDia(l.fecha_prevista)],
        ["Peso neto", (l) => kg(l.neto)],
        ["Existencia", (l) => (l.estado === "aceptado" ? kg(l.existencia) : "—")],
        ["Vence", (l) => <Vence lote={l} />],
      ]} />
    </>
  )
}
