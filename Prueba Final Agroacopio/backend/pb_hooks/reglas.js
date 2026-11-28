// Reglas del centro. Todas las comprobaciones corren dentro de una transacción:
// PocketBase serializa las escrituras, así que dos peticiones simultáneas
// no pueden validar contra el mismo saldo o la misma existencia.

// Un lote ya vencido no se puede despachar, así que tampoco bloquea a los demás.
// Cambiar a true para la lectura literal (un vencido con existencias bloquea).
const VENCIDOS_BLOQUEAN = false

const FACTOR = { A: 1, B: 0.7, C: 0.4 }

const TRANSICIONES = {
  anunciado: ["recibido", "cancelado"],
  recibido: ["en_control"],
  en_control: ["aceptado", "rechazado"],
}

const CAMPOS_LOTE = [
  "codigo", "productor", "producto", "estado", "cantidad_estimada",
  "fecha_prevista", "fotos", "peso_bruto", "peso_recipiente", "calidad",
  "precio_kg", "motivo_rechazo", "fecha_recepcion",
]

const centimos = (n) => Math.round(n * 100)
const dosDecimales = (n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6
const ahora = () => new Date().toISOString().replace("T", " ")
const aFecha = (texto) => new Date(String(texto).replace(" ", "T"))

function diaLocal(d) {
  const p = (n) => String(n).padStart(2, "0")
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate())
}

// Un archivo recién subido no es texto: cuenta siempre como cambio.
const nombresFotos = (r) => Array.from(r.get("fotos") || [])
  .map((f) => (typeof f === "string" ? f : "(nuevo)")).join("|")

// Ejecuta "trabajo" en una transacción. "fallar" aborta con un 400 y mensaje claro.
function enTransaccion(e, trabajo) {
  const appOriginal = e.app
  let motivo = ""
  const fallar = (mensaje) => {
    motivo = mensaje
    throw new Error(mensaje)
  }
  try {
    appOriginal.runInTransaction((tx) => {
      e.app = tx
      trabajo(tx, fallar)
    })
  } catch (err) {
    if (motivo) throw new BadRequestError(motivo)
    throw err
  } finally {
    e.app = appOriginal
  }
}

function buscar(tx, coleccion, filtro, params) {
  return tx.findRecordsByFilter(coleccion, filtro, "", 0, 0, params)
}

function obtener(tx, coleccion, id, fallar, mensaje) {
  try {
    return tx.findRecordById(coleccion, id)
  } catch (_) {
    fallar(mensaje)
  }
}

function codigoNuevo(tx, coleccion, prefijo) {
  for (;;) {
    const codigo = prefijo + $security.randomStringWithAlphabet(6, "ABCDEFGHJKLMNPQRSTUVWXYZ23456789")
    if (buscar(tx, coleccion, "codigo = {:c}", { c: codigo }).length === 0) return codigo
  }
}

// ---------- cálculos ----------

function vencimiento(tx, lote) {
  const producto = tx.findRecordById("productos", lote.getString("producto"))
  const d = aFecha(lote.getString("fecha_recepcion"))
  d.setDate(d.getDate() + producto.getInt("vida_util_dias"))
  return diaLocal(d)
}

// en centésimas de kilo
function existencia(tx, lote) {
  let total = centimos(lote.getFloat("peso_bruto")) - centimos(lote.getFloat("peso_recipiente"))
  for (const d of buscar(tx, "despachos", "lote = {:l}", { l: lote.id })) {
    total -= centimos(d.getFloat("kilos"))
  }
  return total
}

// en centavos
function saldo(tx, productorId) {
  let total = 0
  for (const l of buscar(tx, "lotes", "productor = {:p} && estado = 'aceptado'", { p: productorId })) {
    const neto = (centimos(l.getFloat("peso_bruto")) - centimos(l.getFloat("peso_recipiente"))) / 100
    total += centimos(neto * l.getFloat("precio_kg") * FACTOR[l.getString("calidad")])
  }
  for (const p of buscar(tx, "pagos", "productor = {:p}", { p: productorId })) {
    total -= centimos(p.getFloat("monto"))
  }
  return total
}

// ---------- productores ----------

function crearProductor(e) {
  enTransaccion(e, (tx, fallar) => {
    e.record.set("codigo", codigoNuevo(tx, "productores", "P-"))
    if (buscar(tx, "productores", "telefono = {:t}", { t: e.record.getString("telefono") }).length > 0) {
      fallar("Ya existe un productor con ese teléfono")
    }
    e.next()
  })
}

function editarProductor(e) {
  enTransaccion(e, (tx, fallar) => {
    const actual = tx.findRecordById("productores", e.record.id)
    if (e.record.getString("codigo") !== actual.getString("codigo")) {
      fallar("El código del productor no se puede cambiar")
    }
    e.next()
  })
}

// ---------- lotes ----------

function crearLote(e) {
  enTransaccion(e, (tx, fallar) => {
    const r = e.record
    const estado = r.getString("estado")
    if (estado && estado !== "anunciado") fallar("Un lote siempre nace en la etapa anunciado")
    if (r.getFloat("peso_bruto") || r.getFloat("peso_recipiente") || r.getString("calidad") ||
        r.getFloat("precio_kg") || r.getString("motivo_rechazo") || r.getString("fecha_recepcion")) {
      fallar("Un lote nuevo no puede traer peso, calidad, precio, motivo ni fecha de recepción")
    }
    const estimada = r.getFloat("cantidad_estimada")
    if (!(estimada > 0)) fallar("La cantidad estimada debe ser mayor que cero")
    const prevista = r.getString("fecha_prevista").slice(0, 10)
    if (!prevista) fallar("Indique la fecha prevista de llegada")
    if (prevista < diaLocal(new Date())) fallar("La fecha prevista no puede ser anterior a hoy")

    r.set("estado", "anunciado")
    r.set("codigo", codigoNuevo(tx, "lotes", "L-"))
    e.next()
    registrarEvento(tx, r.id, "", "anunciado")
  })
}

function editarLote(e) {
  enTransaccion(e, (tx, fallar) => {
    const r = e.record
    const actual = tx.findRecordById("lotes", r.id)
    const desde = actual.getString("estado")
    const hasta = r.getString("estado")

    if (r.original().getString("estado") !== desde) {
      fallar("El lote cambió mientras se procesaba la petición. Revise su etapa actual")
    }
    if (!TRANSICIONES[desde]) fallar("Un lote " + desde + " ya no cambia")
    if (TRANSICIONES[desde].indexOf(hasta) < 0) {
      fallar("No se permite pasar de " + desde + " a " + hasta)
    }

    // En cada paso solo pueden cambiar los campos propios de ese paso.
    const permitidos = ["estado"]
    if (hasta === "recibido") permitidos.push("peso_bruto", "peso_recipiente")
    if (hasta === "aceptado") permitidos.push("calidad")
    if (hasta === "rechazado") permitidos.push("motivo_rechazo")
    // Estos los fija el servidor: se descarta lo que envíe el cliente.
    if (hasta === "recibido") r.set("fecha_recepcion", ahora())
    if (hasta === "aceptado") {
      const producto = tx.findRecordById("productos", actual.getString("producto"))
      r.set("precio_kg", producto.getFloat("precio_kg"))
    }
    if (hasta === "recibido") permitidos.push("fecha_recepcion")
    if (hasta === "aceptado") permitidos.push("precio_kg")

    for (const campo of CAMPOS_LOTE) {
      if (permitidos.indexOf(campo) >= 0) continue
      const cambio = campo === "fotos"
        ? nombresFotos(r) !== nombresFotos(actual)
        : r.getString(campo) !== actual.getString(campo)
      if (cambio) {
        fallar("El campo " + campo + " no se puede modificar en este paso")
      }
    }

    if (hasta === "recibido") {
      const bruto = r.getFloat("peso_bruto")
      const tara = r.getFloat("peso_recipiente")
      if (!(bruto > 0)) fallar("El peso bruto debe ser mayor que cero")
      if (tara < 0) fallar("El peso del recipiente no puede ser negativo")
      if (!dosDecimales(bruto) || !dosDecimales(tara)) fallar("Los pesos admiten como máximo 2 decimales")
      if (centimos(tara) > centimos(bruto)) fallar("El peso del recipiente no puede ser mayor que el peso bruto")
      if (centimos(bruto) - centimos(tara) <= 0) fallar("El peso neto debe ser mayor que cero")
    }
    if (hasta === "aceptado" && !FACTOR[r.getString("calidad")]) {
      fallar("Para aceptar un lote asigne la calidad A, B o C")
    }
    if (hasta === "rechazado") {
      r.set("motivo_rechazo", r.getString("motivo_rechazo").trim())
      if (!r.getString("motivo_rechazo")) fallar("Para rechazar un lote indique el motivo")
    }

    e.next()
    registrarEvento(tx, r.id, desde, hasta)
  })
}

function registrarEvento(tx, loteId, desde, hasta) {
  const evento = new Record(tx.findCollectionByNameOrId("eventos"))
  evento.set("lote", loteId)
  evento.set("estado_anterior", desde)
  evento.set("estado_nuevo", hasta)
  evento.set("fecha", ahora())
  tx.save(evento)
}

// ---------- despachos y pagos ----------

function crearDespacho(e) {
  enTransaccion(e, (tx, fallar) => {
    const r = e.record
    const lote = obtener(tx, "lotes", r.getString("lote"), fallar, "El lote indicado no existe")
    if (lote.getString("estado") !== "aceptado") fallar("Solo se despachan lotes aceptados")

    const kilos = r.getFloat("kilos")
    if (!(kilos > 0) || !dosDecimales(kilos)) {
      fallar("Los kilos deben ser mayores que cero, con un máximo de 2 decimales")
    }
    const hoy = diaLocal(new Date())
    const vence = vencimiento(tx, lote)
    if (vence < hoy) fallar("El lote " + lote.getString("codigo") + " está vencido y no se puede despachar")

    const disponible = existencia(tx, lote)
    if (centimos(kilos) > disponible) {
      fallar("Existencias insuficientes: al lote " + lote.getString("codigo") + " le quedan " + disponible / 100 + " kg")
    }

    const otros = buscar(tx, "lotes", "producto = {:p} && estado = 'aceptado' && id != {:id}",
      { p: lote.getString("producto"), id: lote.id })
    for (const otro of otros) {
      const v = vencimiento(tx, otro)
      if (v < vence && (VENCIDOS_BLOQUEAN || v >= hoy) && existencia(tx, otro) > 0) {
        fallar("Primero debe salir el lote " + otro.getString("codigo") + ", que vence el " + v)
      }
    }

    r.set("fecha", ahora())
    e.next()
  })
}

function crearPago(e) {
  enTransaccion(e, (tx, fallar) => {
    const r = e.record
    const productor = obtener(tx, "productores", r.getString("productor"), fallar, "El productor indicado no existe")
    const monto = r.getFloat("monto")
    if (!(monto > 0) || !dosDecimales(monto)) {
      fallar("El monto debe ser mayor que cero, con un máximo de 2 decimales")
    }
    const pendiente = saldo(tx, productor.id)
    if (centimos(monto) > pendiente) {
      fallar("El pago supera el saldo pendiente del productor (" + (pendiente / 100).toFixed(2) + ")")
    }
    r.set("fecha", ahora())
    e.next()
  })
}

// ---------- borrados ----------

function borrarConRegistros(e, usos) {
  enTransaccion(e, (tx, fallar) => {
    for (const [coleccion, campo] of usos) {
      if (buscar(tx, coleccion, campo + " = {:id}", { id: e.record.id }).length > 0) {
        fallar("No se puede borrar porque tiene registros asociados en " + coleccion)
      }
    }
    e.next()
  })
}

module.exports = {
  crearProductor, editarProductor, crearLote, editarLote,
  crearDespacho, crearPago, borrarConRegistros,
}
