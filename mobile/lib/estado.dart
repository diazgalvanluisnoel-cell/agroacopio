import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:pocketbase/pocketbase.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'modelos.dart';

const _espera = Duration(seconds: 10);

String mensajeError(Object e) {
  if (e is ClientException) {
    if (e.statusCode == 0) return 'No se pudo conectar con el servidor.';
    final partes = <String>[(e.response['message'] ?? 'Error del servidor').toString()];
    final datos = e.response['data'];
    if (datos is Map) {
      datos.forEach((campo, d) {
        if (d is Map) partes.add('$campo: ${d['message']}');
      });
    }
    return partes.join(' · ');
  }
  if (e is TimeoutException) return 'El servidor tardó demasiado en responder.';
  return e.toString().replaceFirst('Exception: ', '');
}

/// Datos de la sesión. Guarda en el teléfono lo último que envió el servidor.
class Estado extends ChangeNotifier {
  Estado(this._prefs);

  final SharedPreferences _prefs;
  PocketBase? _pb;
  Timer? _reloj;
  bool _cargando = false;
  bool _repetir = false;
  bool _suscrito = false;
  bool _suscribiendo = false;
  int _sesion = 0;

  Registro? productor;
  List<Registro> lotes = [];
  List<Registro> eventos = [];
  List<Registro> pagos = [];
  List<Registro> productos = [];
  DateTime? actualizado;
  bool enLinea = false;

  String get servidor => _prefs.getString('servidor') ?? 'http://192.168.1.100:8090';

  void iniciar() {
    final guardado = _prefs.getString('datos');
    if (guardado == null) return;
    final d = jsonDecode(guardado) as Map<String, dynamic>;
    _aplicar(d);
    _pb = PocketBase(servidor);
    _arrancar();
  }

  Future<void> entrar(String url, String codigo) async {
    url = url.trim().replaceAll(RegExp(r'/+$'), '');
    if (!url.startsWith('http')) url = 'http://$url';
    final pb = PocketBase(url);
    final RecordModel registro;
    try {
      registro = await pb
          .collection('productores')
          .getFirstListItem(pb.filter('codigo = {:c}', {'c': codigo.trim().toUpperCase()}))
          .timeout(_espera);
    } on ClientException catch (e) {
      if (e.statusCode == 404) {
        throw Exception('No existe ningún productor con ese código.');
      }
      rethrow;
    }
    await _prefs.setString('servidor', url);
    _pb = pb;
    productor = registro.toJson();
    await _guardar();
    _arrancar();
    notifyListeners();
  }

  Future<void> salir() async {
    _sesion++;
    _reloj?.cancel();
    final pb = _pb;
    _pb = null;
    _suscrito = false;
    productor = null;
    lotes = [];
    eventos = [];
    pagos = [];
    productos = [];
    actualizado = null;
    enLinea = false;
    await _prefs.remove('datos');
    notifyListeners();
    try {
      await pb?.realtime.unsubscribe();
    } catch (_) {}
  }

  void _arrancar() {
    _reloj?.cancel();
    _reloj = Timer.periodic(const Duration(seconds: 8), (_) => _vigilar());
    refrescar();
  }

  Future<void> _vigilar() async {
    final pb = _pb;
    if (pb == null) return;
    if (!enLinea) return refrescar();
    try {
      await pb.health.check().timeout(const Duration(seconds: 6));
      _suscribir();
    } catch (_) {
      if (pb != _pb) return;
      enLinea = false;
      notifyListeners();
    }
  }

  Future<void> refrescar() async {
    final pb = _pb;
    final id = productor?['id'] as String?;
    if (pb == null || id == null) return;
    if (_cargando) {
      _repetir = true;
      return;
    }
    _cargando = true;
    final sesion = _sesion;
    try {
      List<Registro> json(List<RecordModel> l) => l.map((r) => r.toJson()).toList();
      final respuestas = await Future.wait([
        pb.collection('lotes').getFullList(
            filter: pb.filter('productor = {:p}', {'p': id}), sort: '-created'),
        pb.collection('eventos').getFullList(
            filter: pb.filter('lote.productor = {:p}', {'p': id}), sort: 'fecha'),
        pb.collection('pagos').getFullList(
            filter: pb.filter('productor = {:p}', {'p': id}), sort: '-fecha'),
        pb.collection('productos').getFullList(sort: 'nombre'),
      ]).timeout(_espera);
      final yo = await pb.collection('productores').getOne(id).timeout(_espera);
      if (sesion != _sesion) return;
      productor = yo.toJson();
      lotes = json(respuestas[0]);
      eventos = json(respuestas[1]);
      pagos = json(respuestas[2]);
      productos = json(respuestas[3]);
      actualizado = DateTime.now();
      enLinea = true;
      await _guardar();
      _suscribir();
    } catch (_) {
      if (sesion == _sesion) enLinea = false;
    } finally {
      _cargando = false;
      if (sesion == _sesion) notifyListeners();
      if (_repetir) {
        _repetir = false;
        unawaited(refrescar());
      }
    }
  }

  // Tiempo real: ante cualquier cambio se vuelven a pedir los datos.
  Future<void> _suscribir() async {
    final pb = _pb;
    if (pb == null || _suscrito || _suscribiendo) return;
    _suscribiendo = true;
    try {
      await pb.realtime.subscribe('PB_CONNECT', (_) => refrescar());
      for (final c in ['lotes', 'eventos', 'pagos', 'productos']) {
        await pb.collection(c).subscribe('*', (_) => refrescar());
      }
      _suscrito = pb == _pb;
    } catch (_) {
      try {
        await pb.realtime.unsubscribe();
      } catch (_) {}
    } finally {
      _suscribiendo = false;
    }
  }

  void _aplicar(Map<String, dynamic> d) {
    List<Registro> lista(String k) =>
        ((d[k] ?? []) as List).map((x) => Map<String, dynamic>.from(x as Map)).toList();
    productor = Map<String, dynamic>.from(d['productor'] as Map);
    lotes = lista('lotes');
    eventos = lista('eventos');
    pagos = lista('pagos');
    productos = lista('productos');
    actualizado = DateTime.tryParse((d['actualizado'] ?? '') as String);
  }

  Future<void> _guardar() => _prefs.setString(
      'datos',
      jsonEncode({
        'productor': productor,
        'lotes': lotes,
        'eventos': eventos,
        'pagos': pagos,
        'productos': productos,
        'actualizado': actualizado?.toIso8601String(),
      }));

  String nombreProducto(String id) {
    for (final p in productos) {
      if (p['id'] == id) return texto(p, 'nombre');
    }
    return 'Producto';
  }

  Uri urlFoto(Registro lote, String archivo) =>
      Uri.parse('$servidor/api/files/lotes/${lote['id']}/$archivo');

  /// Devuelve el código que asignó el servidor.
  Future<String> anunciar(
      String producto, double cantidad, DateTime fecha, List<String> fotos) async {
    final archivos = [
      for (final ruta in fotos) await http.MultipartFile.fromPath('fotos', ruta),
    ];
    final r = await _pb!.collection('lotes').create(body: {
      'productor': productor!['id'],
      'producto': producto,
      'cantidad_estimada': cantidad,
      'fecha_prevista': '${isoDia(fecha)} 00:00:00.000Z',
    }, files: archivos).timeout(const Duration(seconds: 60));
    unawaited(refrescar());
    return r.toJson()['codigo'] as String;
  }

  Future<void> cancelar(String loteId) async {
    await _pb!
        .collection('lotes')
        .update(loteId, body: {'estado': 'cancelado'}).timeout(_espera);
    await refrescar();
  }
}
