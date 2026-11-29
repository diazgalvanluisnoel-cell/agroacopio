/// <reference path="../pb_data/types.d.ts" />
// Datos de prueba. Las fechas se calculan desde el momento en que se ejecuta.
migrate((app) => {
  const nuevo = (coleccion, datos) => {
    const r = new Record(app.findCollectionByNameOrId(coleccion))
    for (const k in datos) r.set(k, datos[k])
    app.save(r)
    return r
  }
  // instante de hace "dias" días, más "horas" horas
  const hace = (dias, horas) => new Date(Date.now() - dias * 86400000 + (horas || 0) * 3600000)
    .toISOString().replace("T", " ")
  const dia = (enDias) => {
    const d = new Date()
    d.setDate(d.getDate() + enDias)
    const p = (n) => String(n).padStart(2, "0")
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " 00:00:00.000Z"
  }

  const producto = {}
  for (const [nombre, precio_kg, vida_util_dias] of [
    ["Mango", 100, 3], ["Tomate", 120, 5], ["Plátano", 80, 10], ["Yuca", 60, 30],
  ]) producto[nombre] = nuevo("productos", { nombre, precio_kg, vida_util_dias })

  const prod = [
    ["P-ANA234", "Ana Pérez", "52345678", "La Loma"],
    ["P-LUS567", "Luis García", "53456789", "El Valle"],
    ["P-MAR892", "Marta Díaz", "54567890", "Río Seco"],
    ["P-JOS345", "José Hernández", "55678901", "Las Palmas"],
    ["P-CAR678", "Carmen López", "56789012", "La Ceiba"],
    ["P-PED923", "Pedro Ruiz", "57890123", "El Mamey"],
  ].map(([codigo, nombre, telefono, zona]) => nuevo("productores", { codigo, nombre, telefono, zona }))

  const puntos = [
    ["Mercado Central", "Calle Principal 10"],
    ["Placita del Norte", "Avenida Norte 45"],
    ["Punto La Estación", "Frente a la terminal"],
  ].map(([nombre, direccion]) => nuevo("puntos_venta", { nombre, direccion }))

  let n = 0
  // dias = antigüedad de la recepción (o del anuncio si aún no llegó)
  const lote = (productor, nombre, estado, dias, extra) => {
    extra = extra || {}
    const llego = ["recibido", "en_control", "aceptado", "rechazado"].indexOf(estado) >= 0
    const datos = {
      codigo: "L-DEMO" + String(++n).padStart(2, "0"),
      productor: prod[productor].id,
      producto: producto[nombre].id,
      estado,
      cantidad_estimada: extra.estimada || 100,
      fecha_prevista: estado === "anunciado" ? dia(n % 3) : dia(-dias),
    }
    if (llego) {
      datos.fecha_recepcion = hace(dias, -1)
      datos.peso_bruto = extra.bruto
      datos.peso_recipiente = extra.tara
    }
    if (estado === "aceptado") {
      datos.calidad = extra.calidad
      datos.precio_kg = producto[nombre].getFloat("precio_kg")
    }
    if (estado === "rechazado") datos.motivo_rechazo = extra.motivo
    const r = nuevo("lotes", datos)

    const pasos = {
      anunciado: [], recibido: ["recibido"], en_control: ["recibido", "en_control"],
      aceptado: ["recibido", "en_control", "aceptado"],
      rechazado: ["recibido", "en_control", "rechazado"], cancelado: ["cancelado"],
    }[estado]
    nuevo("eventos", { lote: r.id, estado_nuevo: "anunciado", fecha: hace(dias + 1) })
    let anterior = "anunciado"
    pasos.forEach((paso, i) => {
      // el primer paso coincide con la recepción; los siguientes, minutos después
      nuevo("eventos", { lote: r.id, estado_anterior: anterior, estado_nuevo: paso, fecha: hace(dias, -1 + i * 0.02) })
      anterior = paso
    })
    return r
  }

  const t1 = lote(0, "Tomate", "aceptado", 2, { bruto: 215, tara: 15, calidad: "A", estimada: 200 })
  lote(0, "Tomate", "aceptado", 1, { bruto: 160, tara: 10, calidad: "B", estimada: 150 })
  lote(1, "Mango", "aceptado", 8, { bruto: 88, tara: 8, calidad: "C", estimada: 90 })
  const y1 = lote(1, "Yuca", "aceptado", 6, { bruto: 320, tara: 20, calidad: "A", estimada: 300 })
  const p1 = lote(2, "Plátano", "aceptado", 4, { bruto: 130, tara: 10, calidad: "B", estimada: 120 })
  lote(3, "Mango", "aceptado", 1, { bruto: 66, tara: 6, calidad: "A", estimada: 60 })
  lote(3, "Yuca", "rechazado", 3, { bruto: 95, tara: 5, motivo: "Producto con pudrición" })
  lote(2, "Tomate", "en_control", 0, { bruto: 75, tara: 5 })
  lote(4, "Plátano", "recibido", 0, { bruto: 105, tara: 5 })
  lote(0, "Yuca", "recibido", 0, { bruto: 210, tara: 10, estimada: 200 })
  lote(4, "Mango", "anunciado", 0, { estimada: 80 })
  lote(1, "Tomate", "anunciado", 0, { estimada: 140 })
  lote(3, "Plátano", "cancelado", 2, { estimada: 50 })

  const despacho = (l, punto, kilos, dias) =>
    nuevo("despachos", { lote: l.id, punto_venta: puntos[punto].id, kilos, fecha: hace(dias) })
  despacho(t1, 0, 80, 1)
  despacho(y1, 1, 100, 3)
  despacho(p1, 2, 50, 2)
  despacho(y1, 0, 40, 1)

  const pago = (productor, monto, nota, dias) =>
    nuevo("pagos", { productor: prod[productor].id, monto, nota, fecha: hace(dias) })
  pago(2, 6720, "Liquidación completa", 1) // 120 kg x 80 x 0,7 -> saldo cero
  pago(0, 10000, "Adelanto", 1)            // queda saldo pendiente
}, (app) => {})
