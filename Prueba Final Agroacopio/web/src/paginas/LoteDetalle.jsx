import { pb } from "../pb.js"
import { FACTOR, NOMBRE_ESTADO, dinero, kg, verDia, verFecha } from "../calculos.js"
import { Campo, Dato, Estado, Formulario, Selector, Tabla, Vence } from "../ui.jsx"

export default function LoteDetalle({ datos, id }) {
  const lote = datos.lotesPorId[id]
  if (!lote) return <p>No se encontró el lote.</p>

  const cambiar = (cambios) => pb.collection("lotes").update(lote.id, cambios)
  const eventos = datos.eventos.filter((e) => e.lote === id)
  const despachos = datos.despachos.filter((d) => d.lote === id)

  return (
    <>
      <h1>Lote {lote.codigo} <Estado estado={lote.estado} /></h1>
      <p>
        {lote.nombreProducto} de <a href={`#/productores/${lote.productor}`}>{lote.nombreProductor}</a>.
        Estimado: {kg(lote.cantidad_estimada)}. Llegada prevista: {verDia(lote.fecha_prevista)}.
      </p>

      {lote.estado === "anunciado" && (
        <>
          <Formulario titulo="Recibir y pesar" boton="Registrar recepción" alEnviar={(v) =>
            cambiar({ estado: "recibido", peso_bruto: Number(v.bruto), peso_recipiente: Number(v.tara) })}>
            <Campo etiqueta="Peso bruto (kg)" name="bruto" type="number" step="0.01" min="0.01" />
            <Campo etiqueta="Peso del recipiente (kg)" name="tara" type="number" step="0.01" min="0" />
          </Formulario>
          <Formulario titulo="Cancelar anuncio (a petición del productor)" boton="Cancelar lote" alEnviar={async () => {
            if (!window.confirm(`¿Cancelar el lote ${lote.codigo}? No se puede deshacer.`)) return "No se canceló."
            await cambiar({ estado: "cancelado" })
          }} />
        </>
      )}
      {lote.estado === "recibido" && (
        <Formulario titulo="Revisión de calidad" boton="Pasar a control"
          alEnviar={() => cambiar({ estado: "en_control" })} />
      )}
      {lote.estado === "en_control" && (
        <>
          <Formulario titulo="Aceptar" boton="Aceptar lote"
            alEnviar={(v) => cambiar({ estado: "aceptado", calidad: v.calidad })}>
            <Selector etiqueta="Calidad" name="calidad"
              opciones={Object.entries(FACTOR).map(([c, x]) => [c, `${c} (paga ${x * 100} %)`])} />
          </Formulario>
          <Formulario titulo="Rechazar" boton="Rechazar lote"
            alEnviar={(v) => cambiar({ estado: "rechazado", motivo_rechazo: v.motivo })}>
            <Campo etiqueta="Motivo" name="motivo" maxLength={300} />
          </Formulario>
        </>
      )}

      <div className="rejilla">
        <Dato titulo="Peso bruto">{kg(lote.neto === null ? null : lote.peso_bruto)}</Dato>
        <Dato titulo="Recipiente">{kg(lote.neto === null ? null : lote.peso_recipiente)}</Dato>
        <Dato titulo="Peso neto">{kg(lote.neto)}</Dato>
        <Dato titulo="Calidad">{lote.calidad || "—"}</Dato>
        <Dato titulo="Precio por kilo">{dinero(lote.estado === "aceptado" ? lote.precio_kg : null)}</Dato>
        <Dato titulo="Valor">{dinero(lote.valor)}</Dato>
        <Dato titulo="Existencia">{kg(lote.estado === "aceptado" ? lote.existencia : null)}</Dato>
        <Dato titulo="Vencimiento"><Vence lote={lote} /></Dato>
      </div>
      {lote.motivo_rechazo && <p className="error">Motivo del rechazo: {lote.motivo_rechazo}</p>}

      {lote.fotos?.length > 0 && (
        <>
          <h2>Fotos</h2>
          <div className="fotos">
            {lote.fotos.map((f) => (
              <a key={f} href={pb.files.getURL(lote, f)} target="_blank" rel="noreferrer">
                <img src={pb.files.getURL(lote, f)} alt={`Foto del lote ${lote.codigo}`} />
              </a>
            ))}
          </div>
        </>
      )}

      <h2>Historial de etapas</h2>
      <Tabla filas={eventos} columnas={[
        ["Fecha", (e) => verFecha(e.fecha)],
        ["De", (e) => NOMBRE_ESTADO[e.estado_anterior] || "—"],
        ["A", (e) => <Estado estado={e.estado_nuevo} />],
      ]} />
      <h2>Despachos de este lote</h2>
      <Tabla filas={despachos} columnas={[
        ["Fecha", (d) => verFecha(d.fecha)],
        ["Punto de venta", (d) => <a href={`#/puntos/${d.punto_venta}`}>{d.punto}</a>],
        ["Kilos", (d) => kg(d.kilos)],
      ]} />
    </>
  )
}
