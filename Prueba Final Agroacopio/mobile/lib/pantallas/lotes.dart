import 'package:flutter/material.dart';

import '../estado.dart';
import '../modelos.dart';
import 'comunes.dart';
import 'detalle.dart';

class ListaLotes extends StatefulWidget {
  const ListaLotes(this.estado, {super.key});

  final Estado estado;

  @override
  State<ListaLotes> createState() => _ListaLotesState();
}

class _ListaLotesState extends State<ListaLotes> {
  String _filtro = '';

  @override
  Widget build(BuildContext context) {
    final e = widget.estado;
    final lotes =
        e.lotes.where((l) => _filtro.isEmpty || l['estado'] == _filtro).toList();
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.only(bottom: 90),
      children: [
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.all(8),
          child: Row(children: [
            for (final f in {'': 'Todos', ...nombresEstado}.entries)
              Padding(
                padding: const EdgeInsets.only(right: 8),
                child: ChoiceChip(
                  label: Text(f.value),
                  selected: _filtro == f.key,
                  onSelected: (_) => setState(() => _filtro = f.key),
                ),
              ),
          ]),
        ),
        if (lotes.isEmpty)
          const Padding(
            padding: EdgeInsets.all(32),
            child: Center(child: Text('No hay lotes que mostrar.')),
          ),
        for (final l in lotes)
          Card(
            margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            child: ListTile(
              title: Text('${l['codigo']} · ${e.nombreProducto(texto(l, 'producto'))}'),
              subtitle: Text(pesado(l)
                  ? 'Peso neto: ${kilos(pesoNeto(l))}'
                  : 'Estimado: ${kilos(numero(l, 'cantidad_estimada'))} · llegada ${verDiaGuardado(texto(l, 'fecha_prevista'))}'),
              trailing: Etiqueta(texto(l, 'estado')),
              onTap: () => Navigator.push(
                  context,
                  MaterialPageRoute(
                      builder: (_) => Detalle(e, texto(l, 'id')))),
            ),
          ),
      ],
    );
  }
}
