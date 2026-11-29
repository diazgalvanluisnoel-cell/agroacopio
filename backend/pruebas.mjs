// Comprueba las garantías del servidor hablando directo con la API.
// Uso (con el servidor encendido):  node pruebas.mjs
// Crea registros de prueba que no se pueden borrar: úselo y luego regenere pb_data.
const URL_PB = process.env.PB_URL || "http://127.0.0.1:8090"
let fallos = 0

async function api(metodo, ruta, cuerpo) {
  const res = await fetch(URL_PB + "/api/collections/" + ruta, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  })
  const texto = await res.text()
  return { ok: res.ok, status: res.status, data: texto ? JSON.parse(texto) : null }
}
function comprobar(nombre, condicion, detalle) {
  console.log((condicion ? "  OK     " : "  FALLA  ") + nombre)
  if (!condicion) {
    fallos++
    if (detalle) console.log("         " + JSON.stringify(detalle.data ?? detalle))
  }
}
const crear = (c, d) => api("POST", c + "/records", d)
const editar = (c, id, d) => api("PATCH", c + "/records/" + id, d)
const hoy = new Date().toLocaleDateString("sv-SE")

const marca = String(Date.now()).slice(-7)
const producto = await crear("productos", { nombre: "Prueba " + marca, precio_kg: 10, vida_util_dias: 10 })
const productor = await crear("productores", { nombre: "Prueba", telefono: "9" + marca, codigo: "FIJADO" })
const punto = await crear("puntos_venta", { nombre: "Punto " + marca })
comprobar("crear producto, productor y punto", producto.ok && productor.ok && punto.ok, productor)
if (!productor.ok || !producto.ok || !punto.ok) process.exit(1)
comprobar("el servidor genera el código del productor", productor.data.codigo?.startsWith("P-"), productor)
comprobar("el código no se puede cambiar", !(await editar("productores", productor.data.id, { codigo: "X" })).ok)

const base = { productor: productor.data.id, producto: producto.data.id, cantidad_estimada: 50, fecha_prevista: hoy }
comprobar("un lote no nace aceptado", !(await crear("lotes", { ...base, estado: "aceptado" })).ok)
comprobar("fecha prevista pasada rechazada", !(await crear("lotes", { ...base, fecha_prevista: "2000-01-01" })).ok)
const lote = await crear("lotes", base)
comprobar("anunciar un lote", lote.ok && lote.data.estado === "anunciado", lote)
if (!lote.ok) process.exit(1)
const id = lote.data.id

comprobar("no se saltan etapas", !(await editar("lotes", id, { estado: "aceptado", calidad: "A" })).ok)
comprobar("recipiente mayor que bruto rechazado",
  !(await editar("lotes", id, { estado: "recibido", peso_bruto: 5, peso_recipiente: 9 })).ok)
const rec = await editar("lotes", id, { estado: "recibido", peso_bruto: 110, peso_recipiente: 10 })
comprobar("recibir el lote", rec.ok, rec)
comprobar("el peso queda congelado", !(await editar("lotes", id, { estado: "en_control", peso_bruto: 999 })).ok)
const con = await editar("lotes", id, { estado: "en_control" })
comprobar("pasar a control", con.ok, con)
const ace = await editar("lotes", id, { estado: "aceptado", calidad: "A", precio_kg: 9999 })
comprobar("aceptar copia el precio del producto", ace.ok && ace.data.precio_kg === 10, ace)
comprobar("un lote aceptado no cambia", !(await editar("lotes", id, { calidad: "C" })).ok)

const ev = await api("GET", `eventos/records?filter=${encodeURIComponent(`lote="${id}"`)}`)
comprobar("hay 4 eventos en el historial", ev.data?.totalItems === 4, ev)
comprobar("no se pueden crear eventos", !(await crear("eventos", { lote: id, estado_nuevo: "x", fecha: hoy })).ok)
comprobar("no se pueden borrar lotes", !(await api("DELETE", "lotes/records/" + id)).ok)

const d = { lote: id, punto_venta: punto.data.id, kilos: 70 }
const dos = await Promise.all([crear("despachos", d), crear("despachos", d)])
comprobar("dos despachos simultáneos: solo uno entra", dos.filter((r) => r.ok).length === 1, dos.map((r) => r.data))

const p = { productor: productor.data.id, monto: 700 }
const pagos = await Promise.all([crear("pagos", p), crear("pagos", p)])
comprobar("dos pagos simultáneos: solo uno entra", pagos.filter((r) => r.ok).length === 1, pagos.map((r) => r.data))
const hecho = pagos.find((r) => r.ok)
if (hecho) comprobar("los pagos no se editan", !(await editar("pagos", hecho.data.id, { monto: 1 })).ok)
comprobar("no se borra un productor con registros",
  !(await api("DELETE", "productores/records/" + productor.data.id)).ok)

console.log(fallos ? `\n${fallos} comprobación(es) fallaron.` : "\nTodas las comprobaciones pasaron.")
process.exit(fallos ? 1 : 0)
