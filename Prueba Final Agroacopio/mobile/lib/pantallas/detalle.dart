import 'package:flutter/material.dart';

import '../estado.dart';
import '../modelos.dart';
import 'comunes.dart';

class Detalle extends StatefulWidget {
  const Detalle(this.estado, this.loteId, {super.key});

  final Estado estado;
  final String loteId;

  @override
  State<Detalle> createState() => _DetalleState();
}

class _DetalleState extends State<Detalle> {
  bool _ocupado = false;

  Future<void> _cancelar() async {
    final si = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Cancelar anuncio'),
        content: const Text('¿Seguro? Esta acción no se puede deshacer.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('No')),
          TextButton(onPressed: () => Navigator.pop(c, true), child: const Text('Sí, cancelar')),
        ],
      ),
    );
    if (si != true || !mounted) return;
    setState(() => _ocupado = true);
    try {
      await widget.estado.cancelar(widget.loteId);
      if (mounted) avisar(context, 'Anuncio cancelado.');
    } catch (e) {
      if (mounted) avisar(context, mensajeError(e));
      await widget.estado.refrescar();
    } finally {
      if (mounted) setState(() => _ocupado = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final e = widget.estado;
    return ListenableBuilder(
      listenable: e,
      builder: (context, _) {
        final encontrados = e.lotes.where((l) => l['id'] == widget.loteId);
        if (encontrados.isEmpty) {
          return Scaffold(
              appBar: AppBar(),
              body: const Center(child: Text('Cargando lote…')));
        }
        final l = encontrados.first;
        final historia = e.eventos.where((x) => x['lote'] == widget.loteId).toList();
        final fotos = (l['fotos'] as List?)?.cast<String>() ?? [];
        final valor = valorLote(l);
        return Scaffold(
          appBar: AppBar(title: Text(texto(l, 'codigo'))),
          body: ListView(children: [
            AvisoSinConexion(e),
            ListTile(
              title: Text(e.nombreProducto(texto(l, 'producto'))),
              trailing: Etiqueta(texto(l, 'estado')),
            ),
            Fila('Cantidad estimada', kilos(numero(l, 'cantidad_estimada'))),
            Fila('Llegada prevista', verDiaGuardado(texto(l, 'fecha_prevista'))),
            if (pesado(l)) Fila('Peso neto', kilos(pesoNeto(l))),
            if (valor != null) ...[
              Fila('Calidad', texto(l, 'calidad')),
              Fila('Precio por kilo', dinero(numero(l, 'precio_kg'))),
              Fila('Valor', dinero(valor)),
            ],
            if (l['estado'] == 'rechazado')
              Card(
                color: Theme.of(context).colorScheme.errorContainer,
                margin: const EdgeInsets.all(12),
                child: ListTile(
                    title: const Text('Motivo del rechazo'),
                    subtitle: Text(texto(l, 'motivo_rechazo'))),
              ),
            if (fotos.isNotEmpty)
              SizedBox(
                height: 130,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.all(8),
                  children: [
                    for (final f in fotos)
                      Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: Image.network(
                          e.urlFoto(l, f).toString(),
                          width: 150,
                          fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => const SizedBox(
                              width: 150, child: Icon(Icons.broken_image)),
                        ),
                      ),
                  ],
                ),
              ),
            const Divider(),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Text('Línea de tiempo',
                  style: Theme.of(context).textTheme.titleMedium),
            ),
            for (final x in historia)
              ListTile(
                leading: const Icon(Icons.circle, size: 14),
                title: Text(nombresEstado[x['estado_nuevo']] ?? ''),
                subtitle: Text(verFecha(texto(x, 'fecha'))),
              ),
            if (l['estado'] == 'anunciado')
              Padding(
                padding: const EdgeInsets.all(16),
                child: OutlinedButton.icon(
                  onPressed: e.enLinea && !_ocupado ? _cancelar : null,
                  icon: const Icon(Icons.cancel),
                  label: Text(e.enLinea
                      ? 'Cancelar anuncio'
                      : 'Cancelar (requiere conexión)'),
                ),
              ),
          ]),
        );
      },
    );
  }
}
