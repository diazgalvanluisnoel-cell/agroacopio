/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const texto = (name, extra) => Object.assign({ name, type: "text" }, extra)
  const numero = (name, extra) => Object.assign({ name, type: "number", min: 0 }, extra)
  const fecha = (name, extra) => Object.assign({ name, type: "date" }, extra)
  const relacion = (name, destino) => ({
    name, type: "relation", required: true, maxSelect: 1, cascadeDelete: false, collectionId: destino.id,
  })

  // "" = abierto (no hay autenticación); null = nadie, salvo el superusuario
  const crear = (name, fields, permisos, indexes) => {
    const c = new Collection({
      type: "base",
      name,
      listRule: "",
      viewRule: "",
      createRule: permisos.crear ? "" : null,
      updateRule: permisos.editar ? "" : null,
      deleteRule: permisos.borrar ? "" : null,
      fields: fields.concat([
        { name: "created", type: "autodate", onCreate: true },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ]),
      indexes: indexes || [],
    })
    app.save(c)
    return c
  }
  const todo = { crear: true, editar: true, borrar: true }

  const productores = crear("productores", [
    texto("codigo"),
    texto("nombre", { required: true, max: 120 }),
    texto("telefono", { required: true, pattern: "^[0-9]{8}$" }),
    texto("zona", { max: 120 }),
  ], todo, [
    "CREATE UNIQUE INDEX idx_productores_codigo ON productores (codigo)",
    "CREATE UNIQUE INDEX idx_productores_telefono ON productores (telefono)",
  ])

  const productos = crear("productos", [
    texto("nombre", { required: true, max: 80 }),
    numero("precio_kg", { required: true, min: 0.01 }),
    numero("vida_util_dias", { required: true, min: 1, onlyInt: true }),
  ], todo, ["CREATE UNIQUE INDEX idx_productos_nombre ON productos (nombre)"])

  const puntos = crear("puntos_venta", [
    texto("nombre", { required: true, max: 120 }),
    texto("direccion", { max: 200 }),
  ], todo, ["CREATE UNIQUE INDEX idx_puntos_nombre ON puntos_venta (nombre)"])

  const lotes = crear("lotes", [
    texto("codigo"),
    relacion("productor", productores),
    relacion("producto", productos),
    {
      name: "estado", type: "select", maxSelect: 1,
      values: ["anunciado", "recibido", "en_control", "aceptado", "rechazado", "cancelado"],
    },
    numero("cantidad_estimada"),
    fecha("fecha_prevista"),
    {
      name: "fotos", type: "file", maxSelect: 3, maxSize: 5242880,
      mimeTypes: ["image/jpeg", "image/png", "image/webp"],
    },
    numero("peso_bruto"),
    numero("peso_recipiente"),
    { name: "calidad", type: "select", maxSelect: 1, values: ["A", "B", "C"] },
    numero("precio_kg"),
    texto("motivo_rechazo", { max: 300 }),
    fecha("fecha_recepcion"),
  ], { crear: true, editar: true }, [
    "CREATE UNIQUE INDEX idx_lotes_codigo ON lotes (codigo)",
    "CREATE INDEX idx_lotes_productor ON lotes (productor)",
    "CREATE INDEX idx_lotes_producto ON lotes (producto, estado)",
  ])

  crear("eventos", [
    relacion("lote", lotes),
    texto("estado_anterior"),
    texto("estado_nuevo", { required: true }),
    fecha("fecha", { required: true }),
  ], {}, ["CREATE INDEX idx_eventos_lote ON eventos (lote)"])

  crear("despachos", [
    relacion("lote", lotes),
    relacion("punto_venta", puntos),
    numero("kilos", { required: true }),
    fecha("fecha"),
  ], { crear: true }, ["CREATE INDEX idx_despachos_lote ON despachos (lote)"])

  crear("pagos", [
    relacion("productor", productores),
    numero("monto", { required: true }),
    texto("nota", { max: 200 }),
    fecha("fecha"),
  ], { crear: true }, ["CREATE INDEX idx_pagos_productor ON pagos (productor)"])
}, (app) => {
  for (const n of ["pagos", "despachos", "eventos", "lotes", "puntos_venta", "productos", "productores"]) {
    app.delete(app.findCollectionByNameOrId(n))
  }
})
