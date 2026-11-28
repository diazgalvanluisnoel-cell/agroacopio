import { pb } from "../pb.js"
import { NOMBRE_ESTADO, dinero, kg, verFecha } from "../calculos.js"
import { Campo, Dato, EnlaceLote, Estado, Formulario, Tabla } from "../ui.jsx"
import { CamposProductor } from "./Productores.jsx"

export default function ProductorDetalle({ datos, id }) {
  const p = datos.productores.find((x) => x.id === id)
  if (!p) return <p>No se encontró el productor.</p>
  const lotes = datos.lotes.filter((l) => l.productor === id)
  const pagos = datos.pagos.filter((x) => x.productor === id)

  // Historial completo: cambios de etapa de sus lotes y pagos, por fecha.
  const historial = [
    ...datos.eventos.filter((e) => datos.lotesPorId[e.lote]?.productor === id).map((e) => ({
      id: e.id, fecha: e.fecha, lote: datos.lotesPorId[e.lote],
      texto: `Lote ${NOMBRE_ESTADO[e.estado_nuevo].toLowerCase()}`,
    })),
    ...pagos.map((x) => ({ id: x.id, fecha: x.fecha, texto: `Pago de ${dinero(x.monto)}` })),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha))

  return (
    <>
      <h1>{p.nombre} <code>{p.codigo}</code></h1>
      <div className="rejilla">
        <Dato titulo="Acreditado">{dinero(p.acreditado)}</Dato>
        <Dato titulo="Pagado">{dinero(p.pagado)}</Dato>
        <Dato titulo="Saldo pendiente">{dinero(p.saldo)}</Dato>
      </div>
      {p.saldo > 0 ? (
        <Formulario titulo="Registrar pago" boton="Pagar" alEnviar={async (v) => {
          const monto = Number(v.monto)
          if (!window.confirm(`¿Registrar un pago de ${dinero(monto)} a ${p.nombre}? No se podrá editar ni borrar.`))
            return "No se registró el pago."
          await pb.collection("pagos").create({ productor: id, monto, nota: v.nota })
          return "Pago registrado."
        }}>
          <Campo etiqueta="Monto" name="monto" type="number" step="0.01" min="0.01" max={p.saldo} />
          <Campo etiqueta="Nota (opcional)" name="nota" required={false} />
        </Formulario>
      ) : <p className="exito">No se le debe nada.</p>}

      <h2>Lotes y lo que acredita cada uno</h2>
      <Tabla filas={lotes} columnas={[
        ["Lote", (l) => <EnlaceLote lote={l} />],
        ["Producto", (l) => l.nombreProducto],
        ["Etapa", (l) => <Estado estado={l.estado} />],
        ["Peso neto", (l) => kg(l.neto)],
        ["Calidad", (l) => l.calidad || "—"],
        ["Valor", (l) => dinero(l.valor)],
      ]} />
      <h2>Pagos</h2>
      <Tabla filas={pagos} columnas={[
        ["Fecha", (x) => verFecha(x.fecha)],
        ["Monto", (x) => dinero(x.monto)],
        ["Nota", (x) => x.nota || "—"],
      ]} />
      <h2>Historial completo</h2>
      <Tabla filas={historial} columnas={[
        ["Fecha", (h) => verFecha(h.fecha)],
        ["Suceso", (h) => h.texto],
        ["Lote", (h) => <EnlaceLote lote={h.lote} />],
      ]} />

      <details>
        <summary>Editar datos del productor</summary>
        <Formulario boton="Guardar cambios" alEnviar={async (v) => {
          await pb.collection("productores").update(id, v)
        }}>
          <CamposProductor valor={p} />
        </Formulario>
      </details>
    </>
  )
}
