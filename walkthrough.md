# Walkthrough: Voidcaster - Sistema de Inspección Táctica y Exploración Total de Zonas

Hemos implementado las dos mecánicas solicitadas para replicar con máxima fidelidad la experiencia y profundidad de **Dawncaster**:

---

## 1. Inspección Profunda de Habilidades y Glosario Táctico (`CardInspectorModal.tsx` + `glossary.ts`)
Siguiendo el sistema de inspección de Dawncaster:
- **Gestos de Activación Intuitivos**:
  - **Móvil / Pantalla Táctil**: Mantener presionado (Long-press) cualquier carta durante 380ms para desplegar su análisis técnico.
  - **Escritorio / PC**: Clic derecho (`contextmenu`) sobre cualquier carta.
  - **Botón Directo**: Icono sutil de información (`ℹ️`) en la cabecera de cada carta.
- **Desglose Exhaustivo de Mecánicas**:
  - **Palabras Clave**: Explicación detallada de *PIERCE* (ignora escudos), *SIPHON* (vampirismo de salud), *EXECUTE* (+50% daño bajo el 50% HP), *PURGE* (agotamiento de combate) y *RETAIN* (persistencia en mano).
  - **Efectos de Estado**: Definición precisa de *Quemadura* (daño que reduce en 1), *Corrosión* (daño directo de nanitos), *Sobrecarga EMP / Shock* (-25% al próximo ataque), *Debilitado*, *Vulnerable*, *Camuflaje Cuántico* (evasión total) y *Sobrecarga*.
  - **Afinidad Elemental**: Rol táctico del tipo de energía (Cinética, Plasma, Cibernética o Vacío).
  - **Previsualización de Mejora (+1)**: Muestra exactamente cómo escala la carta si decides forjarla en la Bahía de Fabricación.

---

## 2. Exploración Total de Zonas (Dawncaster Zone Sweep)
En Dawncaster, visitar un punto de interés no destruye automáticamente las demás oportunidades de la zona:
- **Nodos Persistentes en el Piso**:
  - Al completar un combate o evento narrativo, el nodo completado se marca en verde como **`[COMPLETADO (✓)]`** y regresas al mapa táctico.
  - Los demás nodos del piso permanecen **abiertos y listos para ser explorados**.
- **Libertad Táctica del Jugador**:
  - Puedes decidir **recorrer y limpiar toda la zona** para obtener más créditos, nuevas cartas, implantes y experiencia.
  - Si estás herido, se habilita el botón **`AVANZAR AL SIGUIENTE PISO`** para continuar inmediatamente sin arriesgar tu vida.
  - En los pisos de Jefe (Piso 6), la victoria contra el jefe de sector inicia la transición al siguiente sector o la victoria final.

---

## 3. Despliegue en Producción
- Compilación verificada: `npm run build` en **12.63s** sin advertencias ni errores.
- Suite de pruebas completa: **74/74 tests pasando**.
- **Cambios subidos a GitHub (`main`)**: [https://github.com/jaguridi/voidcaster](https://github.com/jaguridi/voidcaster). Cloudflare Pages actualizará automáticamente la versión pública en tu subdominio.
