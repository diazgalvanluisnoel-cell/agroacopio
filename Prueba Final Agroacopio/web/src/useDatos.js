import { useEffect, useMemo, useState } from "react"
import { pb, mensajeError } from "./pb.js"
import { preparar } from "./calculos.js"

const COLECCIONES = {
  productores: "nombre", productos: "nombre", puntos_venta: "nombre",
  lotes: "-created", eventos: "fecha", despachos: "-fecha", pagos: "-fecha",
}

// Carga todo y lo vuelve a pedir cuando el servidor avisa de un cambio.
export function useDatos() {
  const [crudo, setCrudo] = useState(null)
  const [error, setError] = useState("")
  const [enVivo, setEnVivo] = useState(false)
  const [, setReloj] = useState(0)

  useEffect(() => {
    let activo = true
    let espera = null
    let turno = 0
    const bajas = []

    async function cargar() {
      const mio = ++turno
      try {
        const nombres = Object.keys(COLECCIONES)
        const listas = await Promise.all(
          nombres.map((n) => pb.collection(n).getFullList({ sort: COLECCIONES[n] })),
        )
        if (!activo || mio !== turno) return // llegó una carga más nueva
        setCrudo(Object.fromEntries(nombres.map((n, i) => [n, listas[i]])))
        setError("")
      } catch (err) {
        if (!activo || mio !== turno) return
        setError(mensajeError(err))
        programar(5000)
      }
    }
    function programar(ms = 150) {
      clearTimeout(espera)
      espera = setTimeout(cargar, ms)
    }
    async function suscribir() {
      try {
        // Al conectar o reconectar se recarga, por si hubo cambios mientras tanto.
        bajas.push(await pb.realtime.subscribe("PB_CONNECT", () => {
          setEnVivo(true)
          programar()
        }))
        pb.realtime.onDisconnect = () => activo && setEnVivo(false)
        for (const n of Object.keys(COLECCIONES)) {
          bajas.push(await pb.collection(n).subscribe("*", () => programar()))
        }
        if (!activo) bajas.forEach((baja) => baja())
      } catch {
        if (activo) setTimeout(() => activo && suscribir(), 5000)
      }
    }

    cargar()
    suscribir()
    // Los vencimientos dependen del día: refrescar la vista cada minuto.
    const reloj = setInterval(() => setReloj((x) => x + 1), 60000)
    return () => {
      activo = false
      clearTimeout(espera)
      clearInterval(reloj)
      bajas.forEach((baja) => baja())
    }
  }, [])

  const hoy = new Date().toDateString()
  const datos = useMemo(() => crudo && preparar(crudo), [crudo, hoy])
  return { datos, error, enVivo }
}
