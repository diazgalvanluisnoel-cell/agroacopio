import 'package:flutter/material.dart';

import '../estado.dart';

class Entrada extends StatefulWidget {
  const Entrada(this.estado, {super.key});

  final Estado estado;

  @override
  State<Entrada> createState() => _EntradaState();
}

class _EntradaState extends State<Entrada> {
  late final _servidor = TextEditingController(text: widget.estado.servidor);
  final _codigo = TextEditingController();
  bool _ocupado = false;
  String _error = '';

  @override
  void dispose() {
    _servidor.dispose();
    _codigo.dispose();
    super.dispose();
  }

  Future<void> _entrar() async {
    if (_codigo.text.trim().isEmpty) {
      setState(() => _error = 'Escriba su código de productor.');
      return;
    }
    setState(() {
      _ocupado = true;
      _error = '';
    });
    try {
      await widget.estado.entrar(_servidor.text, _codigo.text);
    } catch (e) {
      if (mounted) setState(() => _error = mensajeError(e));
    } finally {
      if (mounted) setState(() => _ocupado = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('AgroAcopio')),
      body: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          const Icon(Icons.eco, size: 72, color: Color(0xFF1F6B3B)),
          const SizedBox(height: 24),
          TextField(
            controller: _codigo,
            textCapitalization: TextCapitalization.characters,
            autocorrect: false,
            decoration: const InputDecoration(
                labelText: 'Código de productor',
                hintText: 'P-XXXXXX',
                border: OutlineInputBorder()),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _servidor,
            keyboardType: TextInputType.url,
            autocorrect: false,
            decoration: const InputDecoration(
                labelText: 'Dirección del servidor',
                border: OutlineInputBorder()),
          ),
          const SizedBox(height: 16),
          FilledButton(
            onPressed: _ocupado ? null : _entrar,
            child: Text(_ocupado ? 'Entrando…' : 'Entrar'),
          ),
          if (_error.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 16),
              child: Text(_error,
                  style: TextStyle(color: Theme.of(context).colorScheme.error)),
            ),
        ],
      ),
    );
  }
}
