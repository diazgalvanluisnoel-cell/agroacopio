// Nada de esto se guarda: se calcula a partir de lo que hay en el servidor.
// Debe coincidir con backend/pb_hooks/reglas.js
export const FACTOR = { A: 1, B: 0.7, C: 0.4 }
export const ESTADOS = ["anunciado", "recibido", "en_control", "aceptado", "rechazado", "cancelado"]
export const DIAS_POR_VENCER = 2

export const NOMBRE_ESTADO = {
  anunciado: "Anunciado", recibido: "Recibido", en_control: "En control",
  aceptado: "Aceptado", rechazado: "Rechazado", cancelado: "Cancelado",
}

const centimos = (n) => Math.round(n * 100)
export const aFecha = (t) => new Date(String(t).replace(" ", "T"))

export function diaLocal(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
export const verDia = (t) => (t ? t.slice(0, 10).split("-").reverse().join("/") : "—")
export const verFecha = (t) =>
  t ? aFecha(t).toLocaleString("es", { dateStyle: "short", timeStyle: "short" }) : "—"
export const kg = (n) => (n == null ? "—" : `${n.toLocaleString("es", { maximumFractionDigits: 2 })} kg`)
export const dinero = (n) =>
  n == null ? "—" : `$ ${n.toLocaleString("es", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const porId = (lista) => Object.fromEntries(lista.map((x) => [x.id, x]))
const sumar = (lista, campo) => lista.reduce((s, x) => s + centimos(x[campo]), 0) / 100

// Une las colecciones y añade los valores calculados.
export function preparar(datos) {
  const productores = porId(datos.productores)
  const productos = porId(datos.productos)
  const puntos = porId(datos.puntos_venta)
  const hoy = diaLocal()

  const lotes = datos.lotes.map((l) => {
    const producto = productos[l.producto]
    const despachos = datos.despachos.filter((d) => d.lote === l.id)
    const pesado = Boolean(l.fecha_recepcion)
    const neto = pesado ? (centimos(l.peso_bruto) - centimos(l.peso_recipiente)) / 100 : null
    const aceptado = l.estado === "aceptado"
    const valor = aceptado ? centimos(neto * l.precio_kg * FACTOR[l.calidad]) / 100 : null
    const existencia = aceptado ? (centimos(neto) - centimos(sumar(despachos, "kilos"))) / 100 : 0
    let vence = null
    let diasRestantes = null
    if (pesado && producto) {
      const d = aFecha(l.fecha_recepcion)
      d.setDate(d.getDate() + producto.vida_util_dias)
      vence = diaLocal(d)
      diasRestantes = Math.round((Date.parse(vence) - Date.parse(hoy)) / 86400000)
    }
    return {
      ...l, neto, valor, existencia, vence, diasRestantes,
      vencido: vence !== null && vence < hoy,
      nombreProducto: producto?.nombre || "—",
      nombreProductor: productores[l.productor]?.nombre || "—",
    }
  })
  const lotesPorId = porId(lotes)

  const cuentas = datos.productores.map((p) => {
    const acreditado = sumar(lotes.filter((l) => l.productor === p.id && l.estado === "aceptado"), "valor")
    const pagado = sumar(datos.pagos.filter((x) => x.productor === p.id), "monto")
    return { ...p, acreditado, pagado, saldo: (centimos(acreditado) - centimos(pagado)) / 100 }
  })

  const conStock = lotes
    .filter((l) => l.estado === "aceptado" && l.existencia > 0)
    .sort((a, b) => a.vence.localeCompare(b.vence) || a.fecha_recepcion.localeCompare(b.fecha_recepcion))

  const despachos = datos.despachos.map((d) => ({
    ...d,
    lote_: lotesPorId[d.lote],
    punto: puntos[d.punto_venta]?.nombre || "—",
  }))

  // Un lote se puede despachar si no está vencido y ninguno vigente del
  // mismo producto vence antes. El servidor vuelve a comprobarlo.
  const despachables = conStock.filter(
    (l) => !l.vencido && !conStock.some((o) => o.producto === l.producto && !o.vencido && o.vence < l.vence),
  )

  return {
    ...datos, lotes, lotesPorId, despachos, conStock, despachables,
    productores: cuentas,
    porVencer: conStock.filter((l) => !l.vencido && l.diasRestantes <= DIAS_POR_VENCER),
    vencidos: conStock.filter((l) => l.vencido),
    deudaTotal: sumar(cuentas, "saldo"),
    stock: datos.productos.map((p) => ({
      ...p,
      existencia: sumar(conStock.filter((l) => l.producto === p.id), "existencia"),
      vencida: sumar(conStock.filter((l) => l.producto === p.id && l.vencido), "existencia"),
    })),
  }
}
