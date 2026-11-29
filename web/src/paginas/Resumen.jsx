import { ESTADOS, NOMBRE_ESTADO, dinero, kg } from "../calculos.js"
import { Dato, Tabla, columnasStock } from "../ui.jsx"

export default function Resumen({ datos }) {
  return (
    <>
      <h1>Visión de conjunto</h1>
      <div className="rejilla">
        <Dato titulo="Deuda total con productores">{dinero(datos.deudaTotal)}</Dato>
        <Dato titulo="Lotes por vencer">{datos.porVencer.length}</Dato>
        <Dato titulo="Lotes vencidos con existencias">{datos.vencidos.length}</Dato>
      </div>
      <h2>Lotes por etapa</h2>
      <div className="rejilla">
        {ESTADOS.map((e) => (
          <Dato key={e} titulo={NOMBRE_ESTADO[e]}>{datos.lotes.filter((l) => l.estado === e).length}</Dato>
        ))}
      </div>
      <h2>Kilos por producto</h2>
      <Tabla filas={datos.stock} columnas={[
        ["Producto", (p) => p.nombre],
        ["En almacén", (p) => kg(p.existencia)],
        ["De ello, vencido", (p) => kg(p.vencida)],
      ]} />
      <h2>Por vencer (2 días o menos)</h2>
      <Tabla filas={datos.porVencer} columnas={columnasStock} vacio="Ningún lote por vencer." />
    </>
  )
}
