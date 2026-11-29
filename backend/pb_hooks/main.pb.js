/// <reference path="../pb_data/types.d.ts" />
// Cada manejador de PocketBase corre aislado, por eso se hace require() dentro.

onRecordCreateRequest((e) => require(`${__hooks}/reglas.js`).crearProductor(e), "productores")
onRecordUpdateRequest((e) => require(`${__hooks}/reglas.js`).editarProductor(e), "productores")
onRecordCreateRequest((e) => require(`${__hooks}/reglas.js`).crearLote(e), "lotes")
onRecordUpdateRequest((e) => require(`${__hooks}/reglas.js`).editarLote(e), "lotes")
onRecordCreateRequest((e) => require(`${__hooks}/reglas.js`).crearDespacho(e), "despachos")
onRecordCreateRequest((e) => require(`${__hooks}/reglas.js`).crearPago(e), "pagos")

// Los eventos solo los escribe el servidor.
onRecordCreateRequest((e) => {
  throw new BadRequestError("Los eventos los registra únicamente el servidor")
}, "eventos")
onRecordUpdateRequest((e) => {
  throw new BadRequestError("Los eventos, despachos y pagos no se editan")
}, "eventos", "despachos", "pagos")
onRecordDeleteRequest((e) => {
  throw new BadRequestError("Los lotes, despachos, pagos y eventos no se borran")
}, "lotes", "despachos", "pagos", "eventos")

onRecordDeleteRequest((e) => require(`${__hooks}/reglas.js`)
  .borrarConRegistros(e, [["lotes", "productor"], ["pagos", "productor"]]), "productores")
onRecordDeleteRequest((e) => require(`${__hooks}/reglas.js`)
  .borrarConRegistros(e, [["lotes", "producto"]]), "productos")
onRecordDeleteRequest((e) => require(`${__hooks}/reglas.js`)
  .borrarConRegistros(e, [["despachos", "punto_venta"]]), "puntos_venta")
