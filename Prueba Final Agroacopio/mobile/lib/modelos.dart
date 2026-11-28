// Valores calculados. Deben coincidir con backend/pb_hooks/reglas.js
typedef Registro = Map<String, dynamic>;

const factores = {'A': 1.0, 'B': 0.7, 'C': 0.4};

const nombresEstado = {
  'anunciado': 'Anunciado',
  'recibido': 'Recibido',
  'en_control': 'En control',
  'aceptado': 'Aceptado',
  'rechazado': 'Rechazado',
  'cancelado': 'Cancelado',
};

String texto(Registro r, String campo) => (r[campo] ?? '').toString();
double numero(Registro r, String campo) => (r[campo] as num?)?.toDouble() ?? 0;
int _centimos(double n) => (n * 100).round();

bool pesado(Registro lote) => texto(lote, 'fecha_recepcion').isNotEmpty;

double pesoNeto(Registro lote) =>
    (_centimos(numero(lote, 'peso_bruto')) -
        _centimos(numero(lote, 'peso_recipiente'))) /
    100;

double? valorLote(Registro lote) {
  if (lote['estado'] != 'aceptado') return null;
  final factor = factores[lote['calidad']] ?? 0;
  return _centimos(pesoNeto(lote) * numero(lote, 'precio_kg') * factor) / 100;
}

double sumar(Iterable<double> valores) =>
    valores.fold<int>(0, (s, v) => s + _centimos(v)) / 100;

String dinero(double n) => '\$ ${n.toStringAsFixed(2)}';
String kilos(double n) =>
    '${n == n.roundToDouble() ? n.toStringAsFixed(0) : n.toStringAsFixed(2)} kg';

String _dos(int n) => n.toString().padLeft(2, '0');
String isoDia(DateTime d) => '${d.year}-${_dos(d.month)}-${_dos(d.day)}';
String verDia(DateTime d) => '${_dos(d.day)}/${_dos(d.month)}/${d.year}';

/// Fecha sin hora (no se convierte de zona horaria).
String verDiaGuardado(String t) =>
    t.length < 10 ? '—' : t.substring(0, 10).split('-').reversed.join('/');

/// Instante guardado en UTC, mostrado en hora local.
String verFecha(String t) {
  final d = DateTime.tryParse(t)?.toLocal();
  return d == null ? '—' : '${verDia(d)} ${_dos(d.hour)}:${_dos(d.minute)}';
}
