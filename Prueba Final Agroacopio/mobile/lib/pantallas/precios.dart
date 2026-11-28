import 'package:flutter/material.dart';

import '../estado.dart';
import '../modelos.dart';
import 'comunes.dart';

class Precios extends StatelessWidget {
  const Precios(this.estado, {super.key});

  final Estado estado;

  @override
  Widget build(BuildContext context) {
    final titulo = Theme.of(context).textTheme.titleMedium;
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.symmetric(vertical: 12),
      children: [
        Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Text('Precio vigente por kilo', style: titulo)),
        for (final p in estado.productos)
          Fila(texto(p, 'nombre'), dinero(numero(p, 'precio_kg'))),
        const Divider(),
        Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Text('Factor de cada calidad', style: titulo)),
        for (final f in factores.entries)
          Fila('Calidad ${f.key}', '${(f.value * 100).round()} %'),
      ],
    );
  }
}
