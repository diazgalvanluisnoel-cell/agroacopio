import { useEffect, useState } from "react"
import { useDatos } from "./useDatos.js"
import Resumen from "./paginas/Resumen.jsx"
import Lotes from "./paginas/Lotes.jsx"
import LoteDetalle from "./paginas/LoteDetalle.jsx"
import Inventario from "./paginas/Inventario.jsx"
import Despachos from "./paginas/Despachos.jsx"
import Productores from "./paginas/Productores.jsx"
import ProductorDetalle from "./paginas/ProductorDetalle.jsx"
import Catalogo from "./paginas/Catalogo.jsx"
import Puntos, { PuntoDetalle } from "./paginas/Puntos.jsx"

const MENU = [
  ["", "Resumen"], ["lotes", "Lotes"], ["inventario", "Inventario"], ["despachos", "Despachos"],
  ["productores", "Productores"], ["productos", "Productos"], ["puntos", "Puntos de venta"],
]

// Rutas con "#", para no necesitar configuración en el servidor web.
function useRuta() {
  const leer = () => window.location.hash.replace(/^#\/?/, "").split("/")
  const [ruta, setRuta] = useState(leer)
  useEffect(() => {
    const cambiar = () => setRuta(leer())
    window.addEventListener("hashchange", cambiar)
    return () => window.removeEventListener("hashchange", cambiar)
  }, [])
  return ruta
}

export default function App() {
  const { datos, error, enVivo } = useDatos()
  const [seccion = "", id] = useRuta()

  let Pagina = { "": Resumen, lotes: Lotes, inventario: Inventario, despachos: Despachos,
    productores: Productores, productos: Catalogo, puntos: Puntos }[seccion] || Resumen
  if (id && seccion === "lotes") Pagina = LoteDetalle
  if (id && seccion === "productores") Pagina = ProductorDetalle
  if (id && seccion === "puntos") Pagina = PuntoDetalle

  return (
    <>
      <header>
        <strong>🌱 AgroAcopio</strong>
        <nav>
          {MENU.map(([ruta, texto]) => (
            <a key={ruta} href={`#/${ruta}`} className={ruta === seccion ? "activo" : ""}>{texto}</a>
          ))}
        </nav>
        <span className={`conexion ${enVivo ? "si" : ""}`}>{enVivo ? "En vivo" : "Sin conexión en vivo"}</span>
      </header>
      <main>
        {error && <p className="error" role="alert">{error}</p>}
        {datos ? <Pagina key={`${seccion}/${id}`} datos={datos} id={id} /> : !error && <p>Cargando…</p>}
      </main>
    </>
  )
}
