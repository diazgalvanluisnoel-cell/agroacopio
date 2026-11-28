import 'package:flutter/material.dart';

import '../estado.dart';
import '../modelos.dart';
import 'comunes.dart';

class Cuenta extends StatelessWidget {
  const Cuenta(this.estado, {super.key});

  final Estado estado;

  @override
  Widget build(BuildContext context) {
    final acreditado = sumar(estado.lotes.map((l) => valorLote(l) ?? 0.0));
    final pagado = sumar(estado.pagos.map((p) => numero(p, 'monto')));
    final saldo = sumar([acreditado, -pagado]);
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      children: [
        Fila('Total acreditado', dinero(acreditado)),
        Fila('Total pagado', dinero(pagado)),
        Fila('Saldo pendiente', dinero(saldo)),
        const Divider(),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Text('Pagos recibidos',
              style: Theme.of(context).textTheme.titleMedium),
        ),
        if (estado.pagos.isEmpty)
          const ListTile(title: Text('Todavía no hay pagos.')),
        for (final p in estado.pagos)
          ListTile(
            leading: const Icon(Icons.payments),
            title: Text(dinero(numero(p, 'monto'))),
            subtitle: Text([verFecha(texto(p, 'fecha')), texto(p, 'nota')]
                .where((t) => t.isNotEmpty)
                .join(' · ')),
          ),
      ],
    );
  }
}
