import 'dart:io';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../estado.dart';
import '../modelos.dart';
import 'comunes.dart';

class Anunciar extends StatefulWidget {
  const Anunciar(this.estado, {super.key});

  final Estado estado;

  @override
  State<Anunciar> createState() => _AnunciarState();
}

class _AnunciarState extends State<Anunciar> {
  final _formulario = GlobalKey<FormState>();
  final _cantidad = TextEditingController();
  final _fotos = <String>[];
  String? _producto;
  DateTime _fecha = DateTime.now();
  bool _ocupado = false;

  @override
  void dispose() {
    _cantidad.dispose();
    super.dispose();
  }

  double? _leer(String? t) => double.tryParse((t ?? '').trim().replaceAll(',', '.'));

  Future<void> _elegirFecha() async {
    final hoy = DateUtils.dateOnly(DateTime.now());
    final d = await showDatePicker(
      context: context,
      initialDate: _fecha.isBefore(hoy) ? hoy : _fecha,
      firstDate: hoy,
      lastDate: hoy.add(const Duration(days: 365)),
    );
    if (d != null && mounted) setState(() => _fecha = d);
  }

  Future<void> _agregarFoto(ImageSource origen) async {
    try {
      final foto = await ImagePicker()
          .pickImage(source: origen, maxWidth: 1600, imageQuality: 80);
      if (foto != null && mounted && _fotos.length < 3) {
        setState(() => _fotos.add(foto.path));
      }
    } catch (e) {
      if (mounted) avisar(context, 'No se pudo obtener la foto.');
    }
  }

  Future<void> _enviar() async {
    if (!_formulario.currentState!.validate()) return;
    setState(() => _ocupado = true);
    try {
      final codigo = await widget.estado
          .anunciar(_producto!, _leer(_cantidad.text)!, _fecha, _fotos);
      if (!mounted) return;
      await showDialog<void>(
        context: context,
        builder: (c) => AlertDialog(
          title: const Text('Entrega anunciada'),
          content: SelectableText('Código del lote: $codigo'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(c), child: const Text('Aceptar')),
          ],
        ),
      );
      if (mounted) Navigator.pop(context);
    } catch (e) {
      if (mounted) avisar(context, mensajeError(e));
    } finally {
      if (mounted) setState(() => _ocupado = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final e = widget.estado;
    return Scaffold(
      appBar: AppBar(title: const Text('Anunciar entrega')),
      body: ListenableBuilder(
        listenable: e,
        builder: (context, _) => Form(
          key: _formulario,
          child: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                AvisoSinConexion(e),
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      DropdownButtonFormField<String>(
                        initialValue: _producto,
                        decoration: const InputDecoration(
                            labelText: 'Producto', border: OutlineInputBorder()),
                        items: [
                          for (final p in e.productos)
                            DropdownMenuItem(
                                value: texto(p, 'id'),
                                child: Text(texto(p, 'nombre'))),
                        ],
                        onChanged: (v) => _producto = v,
                        validator: (v) => v == null ? 'Elija un producto' : null,
                      ),
                      const SizedBox(height: 16),
                      TextFormField(
                        controller: _cantidad,
                        keyboardType:
                            const TextInputType.numberWithOptions(decimal: true),
                        decoration: const InputDecoration(
                            labelText: 'Cantidad estimada (kg)',
                            border: OutlineInputBorder()),
                        validator: (v) => (_leer(v) ?? 0) > 0
                            ? null
                            : 'Debe ser mayor que cero',
                      ),
                      const SizedBox(height: 16),
                      OutlinedButton.icon(
                        onPressed: _elegirFecha,
                        icon: const Icon(Icons.calendar_today),
                        label: Text('Llegada prevista: ${verDia(_fecha)}'),
                      ),
                      const SizedBox(height: 16),
                      Text('Fotos (opcional, ${_fotos.length}/3)'),
                      Wrap(spacing: 8, children: [
                        for (final ruta in _fotos)
                          InputChip(
                            avatar: Image.file(File(ruta), fit: BoxFit.cover),
                            label: Text('Foto ${_fotos.indexOf(ruta) + 1}'),
                            onDeleted: () => setState(() => _fotos.remove(ruta)),
                          ),
                      ]),
                      if (_fotos.length < 3)
                        Row(children: [
                          TextButton.icon(
                              onPressed: () => _agregarFoto(ImageSource.camera),
                              icon: const Icon(Icons.photo_camera),
                              label: const Text('Cámara')),
                          TextButton.icon(
                              onPressed: () => _agregarFoto(ImageSource.gallery),
                              icon: const Icon(Icons.photo),
                              label: const Text('Galería')),
                        ]),
                      const SizedBox(height: 16),
                      FilledButton(
                        onPressed: e.enLinea && !_ocupado ? _enviar : null,
                        child: Text(_ocupado ? 'Enviando…' : 'Anunciar'),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
