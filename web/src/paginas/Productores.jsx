import { pb } from "../pb.js"
import { dinero } from "../calculos.js"
import { Campo, Formulario, Tabla } from "../ui.jsx"
import { Borrar } from "./comun.jsx"

export const CamposProductor = ({ valor = {} }) => (
  <>
    <Campo etiqueta="Nombre" name="nombre" defaultValue={valor.nombre} />
    <Campo etiqueta="Teléfono (8 dígitos)" name="telefono" defaultValue={valor.telefono}
      pattern="[0-9]{8}" inputMode="numeric" maxLength={8} />
    <Campo etiqueta="Zona (opcional)" name="zona" defaultValue={valor.zona} required={false} />
  </>
)

export default function Productores({ datos }) {
  return (
    <>
      <h1>Productores</h1>
      <Formulario titulo="Registrar productor" boton="Registrar" alEnviar={async (v) => {
        const p = await pb.collection("productores").create(v)
        return `Productor registrado. Su código es ${p.codigo}`
      }}>
        <CamposProductor />
      </Formulario>
      <Tabla filas={datos.productores} columnas={[
        ["Código", (p) => <code>{p.codigo}</code>],
        ["Nombre", (p) => <a href={`#/productores/${p.id}`}>{p.nombre}</a>],
        ["Teléfono", (p) => p.telefono],
        ["Acreditado", (p) => dinero(p.acreditado)],
        ["Pagado", (p) => dinero(p.pagado)],
        ["Se le debe", (p) => <strong>{dinero(p.saldo)}</strong>],
        ["", (p) => <Borrar coleccion="productores" registro={p} />],
      ]} />
    </>
  )
}
