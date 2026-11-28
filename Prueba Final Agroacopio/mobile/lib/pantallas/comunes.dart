import 'package:flutter/material.dart';

import '../estado.dart';
import '../modelos.dart';

/// Aviso visible cuando se muestran datos guardados.
class AvisoSinConexion extends StatelessWidget {
  const AvisoSinConexion(this.estado, {super.key});

  final Estado estado;

  @override
  Widget build(BuildContext context) {
    if (estado.enLinea) return const SizedBox.shrink();
    final cuando = estado.actualizado == null
        ? 'Aún no se han descargado datos.'
        : 'Datos del ${verFecha(estado.actualizado!.toIso8601String())}; pueden estar desactualizados.';
    return Container(
      width: double.infinity,
      color: Colors.amber.shade200,
      padding: const EdgeInsets.all(12),
      child: Text('Sin conexión con el centro. $cuando',
          style: const TextStyle(color: Colors.black87)),
    );
  }
}

class Etiqueta extends StatelessWidget {
  const Etiqueta(this.etapa, {super.key});

  final String etapa;

  static const _colores = {
    'anunciado': Color(0xFFDBE9FF),
    'recibido': Color(0xFFFFEDC2),
    'en_control': Color(0xFFEADCFF),
    'aceptado': Color(0xFFCDEED5),
    'rechazado': Color(0xFFFFD8D3),
    'cancelado': Color(0xFFE4E7E4),
  };

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(
            color: _colores[etapa], borderRadius: BorderRadius.circular(20)),
        child: Text(nombresEstado[etapa] ?? etapa,
            style: const TextStyle(fontSize: 12, color: Colors.black87)),
      );
}

class Fila extends StatelessWidget {
  const Fila(this.titulo, this.valor, {super.key});

  final String titulo;
  final String valor;

  @override
  Widget build(BuildContext context) => ListTile(
        dense: true,
        title: Text(titulo),
        trailing: Text(valor, style: Theme.of(context).textTheme.titleMedium),
      );
}

void avisar(BuildContext context, String mensaje) => ScaffoldMessenger.of(context)
    .showSnackBar(SnackBar(content: Text(mensaje)));
