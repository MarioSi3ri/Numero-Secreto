# 🌌 Número Secreto — Edición Star Wars

<p align="center">
  <strong>Juego web interactivo de deducción numérica con dos modos, progresión y una experiencia visual inspirada en el universo de Star Wars.</strong>
</p>

<p align="center">
  <a href="https://mariosi3ri.github.io/Numero-Secreto/">🚀 Jugar en línea</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5" />
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3" />
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/GitHub%20Pages-deployed-222222?style=for-the-badge&logo=github" alt="GitHub Pages" />
  <img src="https://img.shields.io/badge/Licencia-MIT-1f883d?style=for-the-badge" alt="Licencia MIT" />
</p>

<p align="center">
  <img width="830" height="521" alt="Captura del Juego para adivinar números" src="https://github.com/user-attachments/assets/287b1261-7a14-4900-8474-7694ff2b0e69" />
</p>
<p align="center">
  <em>Imagen ilustrativa del juego "Número Secreto".</em>
</p>

---

## 📖 Descripción

**Número Secreto** es un juego web de deducción con temática galáctica y dos modos: encontrar un número mediante pistas de búsqueda binaria o descifrar un código de dígitos únicos al estilo Mastermind. Cada ronda incluye escudos, historial y ayudas; las partidas también contribuyen a una puntuación, rangos, alineación y logros.

La aplicación es estática: no requiere servidor de aplicación ni base de datos. El juego se ejecuta en el navegador y guarda el progreso y las preferencias localmente mediante `localStorage`.

## 🎮 Características principales

- 🔢 **Número Secreto:** encuentra un número entre 1 y 20, 1 y 100 o 1 y 500, según la dificultad.
- 🔐 **Código Jedi:** descifra un código de 3 o 4 dígitos sin repetir; recibe pistas de dígitos exactos y presentes en otra posición.
- 🛡️ Escudos e historial de intentos en ambos modos.
- ⏱️ Opción de contrarreloj con bonificación de puntuación por tiempo restante.
- 🧭 Asistente binario opcional que muestra el punto medio recomendado.
- ⚡ Energía de la Fuerza para usar el escáner y las ayudas de propiedades o descarte; se puede recargar resolviendo retos mentales.
- 🏅 Puntos, rachas, rangos, alineación y ocho logros persistentes.
- 📊 Archivo de estadísticas con partidas, victorias, mejor racha, eficiencia y logros; permite reiniciar el progreso.
- 🎨 Interfaz adaptable a móvil y escritorio, tema visual dinámico y retratos que reaccionan al estado de la partida.
- 🔊 Efectos de sonido generados con Web Audio y modal de victoria con música, controles de reproducción y progreso.
- ⚙️ Preferencias persistentes para modo, dificultad, asistente, contrarreloj y sonido.
- 📱 Iconos y manifiesto web enlazados desde `img/`.

## 🕹️ ¿Cómo se juega?

### Número Secreto

1. Elige la dificultad: **Padawan** (1–20), **Caballero** (1–100) o **Maestro** (1–500).
2. Introduce un número entero dentro del rango y pulsa **Verificar** o presiona **Enter**.
3. Usa la pista de número mayor o menor para reducir el rango. El asistente binario, si está activado, indica el punto medio recomendado.
4. Cada error consume un escudo. Puedes usar el escáner para reducir el rango y la lectura de propiedades para obtener una pista adicional.

### Código Jedi

1. Elige un código de **3 dígitos (Padawan)** o **4 dígitos (Maestro)**.
2. Forma una combinación con dígitos únicos del 0 al 9 y envíala.
3. Interpreta las pistas: verde significa dígito y posición correctos; ámbar, dígito correcto en otra posición; gris, dígito que no está en el código.
4. Usa el escáner para revelar un dígito y su posición, o el descarte para eliminar dígitos que no forman parte del código.

En ambos modos puedes activar el contrarreloj desde los ajustes. Las ayudas consumen Energía de la Fuerza; si necesitas recargar, resuelve el reto mental. Cada ronda termina al acertar, agotar los escudos o dejar que el tiempo llegue a cero cuando el temporizador esté activado.

### Atajos disponibles

| Atajo | Acción |
| --- | --- |
| `Enter` | Verificar un número en Número Secreto o enviar el código completo en Código Jedi. |
| `0–9` | Introducir dígitos en Código Jedi cuando no hay un modal abierto. |
| `Backspace` | Borrar el último dígito del código Jedi. |
| `Alt + A` | Abrir la guía de ayuda. |
| `Alt + S` | Abrir el archivo de estadísticas y logros. |
| `Escape` | Cerrar las ventanas modales abiertas. |

## 🧰 Tecnologías utilizadas

| Tecnología | Uso |
| --- | --- |
| **HTML5** | Estructura semántica, formularios, controles, diálogos y reproductor de audio. |
| **CSS3** | Diseño adaptable, temas, animaciones, transiciones y estados de la interfaz. |
| **JavaScript vanilla** | Lógica de los modos, estado de la partida, eventos, renderizado y progresión. |
| **Web Crypto API** | Generación aleatoria segura cuando está disponible; existe una alternativa para entornos sin esta API. |
| **`localStorage`** | Guardado local del progreso y las preferencias en el navegador. |
| **Web Audio API y audio HTML5** | Efectos de sonido y reproducción de música en la celebración. |
| **Google Fonts** | Fuentes `Chakra Petch` e `Inter`, cargadas desde Google Fonts. |
| **GitHub Pages** | Hospedaje estático de la versión publicada. |

No se utiliza `package.json`, npm, un framework frontend, un backend ni un proceso de compilación. La única dependencia visual externa es Google Fonts; el resto de la interfaz y la lógica se implementan con los recursos del repositorio y las API del navegador.

## 📁 Estructura del proyecto

```text
Numero-Secreto/
├── aud/
│   └── 01. Main Title (Star Wars).mp3  # Música del modal de victoria
├── css/
│   └── style.css                       # Estilos, temas y diseño adaptable
├── img/                                # Retratos, fondos, iconos y recursos de la interfaz
│   ├── manifest.json                   # Manifiesto web
│   ├── anakin.png                      # Retrato inicial
│   ├── dark.png                        # Retrato para estado de peligro
│   ├── vader.png                       # Retrato al perder
│   ├── darkvaderSW.png                 # Retrato de racha
│   ├── empire.webp                     # Imagen del modal de victoria
│   └── ...                             # Fondos, favicons e iconos de plataforma
├── js/
│   ├── app.js                          # Eventos, flujo de partida, temporizador y modales
│   ├── logic.js                        # Reglas, rondas, ayudas, puntuación y logros
│   ├── security.js                     # Validación, aleatoriedad y utilidades seguras del DOM
│   ├── storage.js                      # Lectura, validación y guardado del perfil local
│   └── ui.js                           # Renderizado de la interfaz, estadísticas y sonidos
├── index.html                          # Estructura de la aplicación y carga de scripts
├── LICENSE                             # Licencia MIT
└── README.md                           # Documentación del proyecto
```

## 🧩 Arquitectura y funcionamiento

La aplicación separa la interfaz, las reglas del juego y la persistencia en cinco archivos JavaScript, cargados en orden desde `index.html`:

- `js/security.js` proporciona el generador aleatorio, validación estricta de números y utilidades para actualizar el DOM con texto y elementos seguros.
- `js/storage.js` crea, valida y guarda el perfil en `localStorage`, incluidas las opciones y el progreso.
- `js/logic.js` contiene las reglas de Número Secreto y Código Jedi, sus dificultades, escudos, pistas, puntuación, rangos y logros.
- `js/ui.js` renderiza el HUD, los estados de las rondas, el historial, las estadísticas y los efectos de sonido.
- `js/app.js` conecta la lógica con los controles, el temporizador opcional, los modales y los eventos de teclado.

El progreso se guarda en el navegador utilizado; no se sincroniza entre dispositivos. Se puede borrar desde **Archivo Jedi y Logros → Reiniciar progreso**. Los secretos de una ronda se mantienen dentro del módulo de lógica y no forman parte del estado público que se renderiza.

## 🚀 Instalación y ejecución local

### Requisitos previos

Solo necesitas:

- Un navegador moderno compatible con HTML5, CSS3 y JavaScript.
- Git, si deseas clonar el repositorio.
- Un editor de código, opcional, para modificar los archivos.

No es necesario instalar Node.js, npm, un servidor backend ni una base de datos.

### 1. Clonar el repositorio

```bash
git clone https://github.com/MarioSi3ri/Numero-Secreto.git
cd Numero-Secreto
```

### 2. Abrir la aplicación

Abre `index.html` directamente en un navegador o inicia un servidor estático local. Por ejemplo, con Python:

```bash
python3 -m http.server 8000
```

Después visita:

```text
http://localhost:8000
```

El servidor local no requiere configuración ni compilación; únicamente sirve los archivos estáticos del proyecto.

## 🌐 Versión publicada

La versión web está publicada mediante GitHub Pages:

**[https://mariosi3ri.github.io/Numero-Secreto/](https://mariosi3ri.github.io/Numero-Secreto/)**

Para publicar cambios, actualiza los archivos del proyecto y súbelos a la rama configurada para GitHub Pages. No se requiere un proceso de compilación.

## 🛠️ Personalización y desarrollo

Para adaptar el juego, revisa principalmente:

- `BINARY_DIFFICULTIES` y `JEDI_CONFIGS` en `js/logic.js`: rangos, escudos, tiempo y puntuación base de cada dificultad.
- `submitBinaryGuess()` y `submitJediGuess()` en `js/logic.js`: validación y resolución de los intentos.
- `applyScannerPower()` y `applySecondaryPower()` en `js/logic.js`: ayudas disponibles para cada modo.
- `ACHIEVEMENTS` y `evaluateAchievements()` en `js/logic.js`: catálogo y condiciones de los logros.
- `createDefaultProfile()` en `js/storage.js`: preferencias y valores iniciales del progreso.
- `js/app.js`: eventos, temporizador, flujo de partida y comportamiento de los modales.
- `js/ui.js` y `css/style.css`: contenido renderizado, estilos, temas y adaptación a pantallas.
- `index.html`: estructura, textos, iconos y referencias a los archivos.

Al cambiar la ubicación o el nombre de un recurso, actualiza también sus referencias en `index.html`, `css/style.css` o los archivos de `js/` que lo utilicen.

## ✅ Validación manual

No se incluyen pruebas automatizadas ni un proceso de compilación. Para validar cambios, inicia el sitio localmente y comprueba:

1. El cambio entre Número Secreto y Código Jedi y sus respectivas dificultades.
2. Las pistas, el historial, los escudos y los estados de victoria y derrota en ambos modos.
3. Las ayudas, el consumo y la recarga de Energía de la Fuerza.
4. El temporizador activado y desactivado, y la bonificación por tiempo.
5. El guardado del progreso y las preferencias después de recargar la página.
6. Las estadísticas, los logros, el reinicio del progreso y los modales.
7. Los atajos de teclado, el sonido y los controles de reproducción de la música.
8. La presentación en una ventana de escritorio y en una pantalla móvil.

## 🔮 Mejoras futuras

- Añadir pruebas automatizadas para las reglas, las pistas y la persistencia.
- Mejorar la navegación accesible por teclado y la experiencia con lectores de pantalla.
- Reducir el tamaño de los recursos de imagen y audio para mejorar la carga.
- Añadir una estrategia de actualización o migración del perfil guardado al cambiar su formato.
- Implementar soporte sin conexión si se incorpora un service worker.

## ⚠️ Aviso sobre la temática

Este proyecto es una pieza educativa y de portafolio creada por fans. Las referencias, nombres, imágenes, sonidos y elementos relacionados con **Star Wars** pertenecen a sus respectivos titulares de derechos, incluyendo Lucasfilm Ltd. y The Walt Disney Company. Este repositorio no pretende reclamar propiedad sobre dichas marcas ni representar un producto oficial.

## 📄 Licencia

El código de este proyecto se distribuye bajo la **Licencia MIT**. Consulta el archivo [LICENSE](LICENSE) para conocer las condiciones completas de uso, modificación y distribución.

## 👤 Autor

**Mario Sierra Neri**

- GitHub: [@MarioSi3ri](https://github.com/MarioSi3ri)

---

<p align="center">
  Hecho con 🌌, JavaScript y mucha imaginación galáctica.
</p>
