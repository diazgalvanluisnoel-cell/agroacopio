import { pb } from "../pb.js"
import { kg, verDia, verFecha } from "../calculos.js"
import { Campo, EnlaceLote, Formulario, Selector, Tabla } from "../ui.jsx"

export default function Despachos({ datos }) {
  return (
    <>
      <h1>Despachos</h1>
      <Formulario titulo="Registrar despacho" boton="Despachar" alEnviar={async (v) => {
        await pb.collection("despachos").create({ lote: v.lote, punto_venta: v.punto, kilos: Number(v.kilos) })
        return "Despacho registrado."
      }}>
        <Selector etiqueta="Lote (primero vence, primero sale)" name="lote" opciones={datos.despachables.map((l) =>
          [l.id, `${l.codigo} · ${l.nombreProducto} · ${kg(l.existencia)} · vence ${verDia(l.vence)}`])} />
        <Selector etiqueta="Punto de venta" name="punto" opciones={datos.puntos_venta.map((p) => [p.id, p.nombre])} />
        <Campo etiqueta="Kilos" name="kilos" type="number" step="0.01" min="0.01" />
      </Formulario>
      <h2>Despachos registrados</h2>
      <Tabla filas={datos.despachos} columnas={[
        ["Fecha", (d) => verFecha(d.fecha)],
        ["Lote", (d) => <EnlaceLote lote={d.lote_} />],
        ["Producto", (d) => d.lote_?.nombreProducto],
        ["Punto de venta", (d) => <a href={`#/puntos/${d.punto_venta}`}>{d.punto}</a>],
        ["Kilos", (d) => kg(d.kilos)],
      ]} />
    </>
  )
}
