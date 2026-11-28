import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'estado.dart';
import 'pantallas/entrada.dart';
import 'pantallas/inicio.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final estado = Estado(await SharedPreferences.getInstance())..iniciar();
  runApp(AgroAcopio(estado));
}

class AgroAcopio extends StatelessWidget {
  const AgroAcopio(this.estado, {super.key});

  final Estado estado;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'AgroAcopio',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorSchemeSeed: const Color(0xFF1F6B3B)),
      locale: const Locale('es'),
      supportedLocales: const [Locale('es')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      home: ListenableBuilder(
        listenable: estado,
        builder: (_, _) =>
            estado.productor == null ? Entrada(estado) : Inicio(estado),
      ),
    );
  }
}
