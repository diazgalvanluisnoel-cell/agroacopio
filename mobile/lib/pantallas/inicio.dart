import 'package:flutter/material.dart';

import '../estado.dart';
import '../modelos.dart';
import 'anunciar.dart';
import 'comunes.dart';
import 'cuenta.dart';
import 'lotes.dart';
import 'precios.dart';

class Inicio extends StatefulWidget {
  const Inicio(this.estado, {super.key});

  final Estado estado;

  @override
  State<Inicio> createState() => _InicioState();
}

class _InicioState extends State<Inicio> with WidgetsBindingObserver {
  int _pestana = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) widget.estado.refrescar();
  }

  Future<void> _cambiarCodigo() async {
    final si = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Cambiar de código'),
        content: const Text('Se borrarán los datos guardados en este teléfono.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('No')),
          TextButton(onPressed: () => Navigator.pop(c, true), child: const Text('Salir')),
        ],
      ),
    );
    if (si == true) await widget.estado.salir();
  }

  @override
  Widget build(BuildContext context) {
    final e = widget.estado;
    final p = e.productor!;
    return Scaffold(
      appBar: AppBar(
        title: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(texto(p, 'nombre')),
          Text(texto(p, 'codigo'), style: Theme.of(context).textTheme.bodySmall),
        ]),
        actions: [
          IconButton(
              tooltip: 'Cambiar de código',
              onPressed: _cambiarCodigo,
              icon: const Icon(Icons.logout)),
        ],
      ),
      body: Column(children: [
        AvisoSinConexion(e),
        Expanded(
          child: RefreshIndicator(
            onRefresh: e.refrescar,
            child: [ListaLotes(e), Cuenta(e), Precios(e)][_pestana],
          ),
        ),
      ]),
      floatingActionButton: _pestana != 0
          ? null
          : FloatingActionButton.extended(
              // Anunciar necesita el servidor.
              onPressed: e.enLinea
                  ? () => Navigator.push(
                      context, MaterialPageRoute(builder: (_) => Anunciar(e)))
                  : null,
              backgroundColor: e.enLinea ? null : Colors.grey.shade400,
              icon: const Icon(Icons.add),
              label: const Text('Anunciar entrega'),
            ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _pestana,
        onDestinationSelected: (i) => setState(() => _pestana = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.inventory_2), label: 'Mis lotes'),
          NavigationDestination(icon: Icon(Icons.account_balance_wallet), label: 'Mi cuenta'),
          NavigationDestination(icon: Icon(Icons.sell), label: 'Precios'),
        ],
      ),
    );
  }
}
