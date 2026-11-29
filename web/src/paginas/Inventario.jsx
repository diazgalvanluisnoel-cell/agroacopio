import { kg } from "../calculos.js"
import { Tabla, columnasStock } from "../ui.jsx"

export default function Inventario({ datos }) {
  return (
    <>
      <h1>Inventario</h1>
      <p>Ordenado por el lote que vence primero. Vencidos: {datos.vencidos.length}. Por vencer: {datos.porVencer.length}.</p>
      {datos.stock.map((p) => (
        <section key={p.id}>
          <h2>{p.nombre}: {kg(p.existencia)}</h2>
          <Tabla filas={datos.conStock.filter((l) => l.producto === p.id)} columnas={columnasStock}
            vacio="Sin existencias." />
        </section>
      ))}
    </>
  )
}
