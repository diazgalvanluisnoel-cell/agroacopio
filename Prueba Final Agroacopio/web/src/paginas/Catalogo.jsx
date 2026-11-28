import { useState } from "react"
import { pb } from "../pb.js"
import { dinero } from "../calculos.js"
import { Campo, Formulario, Tabla } from "../ui.jsx"
import { Borrar } from "./comun.jsx"

export default function Catalogo({ datos }) {
  const [editando, setEditando] = useState(null)
  const actual = datos.productos.find((p) => p.id === editando)

  return (
    <>
      <h1>Catálogo de productos</h1>
      <Formulario key={editando || "nuevo"}
        titulo={actual ? `Editar ${actual.nombre}` : "Nuevo producto"}
        boton={actual ? "Guardar cambios" : "Añadir"}
        extra={actual && <button type="button" onClick={() => setEditando(null)}>Cerrar edición</button>}
        alEnviar={async (v) => {
          const cuerpo = { nombre: v.nombre.trim(), precio_kg: Number(v.precio), vida_util_dias: Number(v.vida) }
          if (actual) {
            await pb.collection("productos").update(actual.id, cuerpo)
            setEditando(null)
          } else await pb.collection("productos").create(cuerpo)
        }}>
        <Campo etiqueta="Nombre" name="nombre" defaultValue={actual?.nombre} />
        <Campo etiqueta="Precio por kilo" name="precio" type="number" step="0.01" min="0.01" defaultValue={actual?.precio_kg} />
        <Campo etiqueta="Vida útil (días)" name="vida" type="number" step="1" min="1" defaultValue={actual?.vida_util_dias} />
      </Formulario>
      <p>Cambiar el precio no afecta a los lotes ya aceptados.</p>
      <Tabla filas={datos.productos} columnas={[
        ["Producto", (p) => p.nombre],
        ["Precio por kilo", (p) => dinero(p.precio_kg)],
        ["Vida útil", (p) => `${p.vida_util_dias} días`],
        ["", (p) => (
          <span className="acciones">
            <button type="button" onClick={() => setEditando(p.id)}>Editar</button>
            <Borrar coleccion="productos" registro={p} />
          </span>
        )],
      ]} />
    </>
  )
}
