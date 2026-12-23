const $ = id => document.getElementById(id);
const PANTALLAS = ["inicio", "crear", "leer", "clave", "carta"];
let cartaActual = null;

function mostrar(id) {
  PANTALLAS.forEach(p => ($(p).hidden = p !== id));
}

// Ignora mayúsculas, acentos, espacios y símbolos
function normalizar(texto) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z]/g, "");
}

// La carta viaja dentro del link (después del #, que no se envía al servidor)
function codificar(datos) {
  const bytes = new TextEncoder().encode(JSON.stringify(datos));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodificar(link) {
  try {
    const codigo = link.split("#c=")[1].trim();
    const binario = atob(codigo.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(binario, c => c.charCodeAt(0));
    const datos = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof datos.n !== "string" || typeof datos.m !== "string") return null;
    const largo = normalizar(datos.n).length;
    return largo >= 1 && largo <= 12 ? datos : null;
  } catch {
    return null;
  }
}

/* Crear */
$("formCrear").addEventListener("submit", e => {
  e.preventDefault();
  const n = $("nombre").value.trim();
  const m = $("mensaje").value.trim();
  if (!normalizar(n) || !m) {
    $("errorCrear").textContent = "Escribe un nombre con letras y un mensaje.";
    return;
  }
  $("errorCrear").textContent = "";
  $("link").value = location.href.split("#")[0] + "#c=" + codificar({ n, m });
  $("resultado").hidden = false;
  $("copiar").textContent = "Copiar link";
});

$("formCrear").addEventListener("input", () => ($("resultado").hidden = true));

$("copiar").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("link").value);
    $("copiar").textContent = "¡Copiado!";
  } catch {
    $("link").select();
    $("copiar").textContent = "Cópialo manualmente";
  }
});

/* Leer */
$("formLeer").addEventListener("submit", e => {
  e.preventDefault();
  const datos = decodificar($("pegar").value);
  if (!datos) {
    $("errorLeer").textContent = "Ese link no es válido o está incompleto.";
    return;
  }
  $("errorLeer").textContent = "";
  pedirNombre(datos);
});

/* Casillas */
function pedirNombre(datos) {
  cartaActual = datos;
  $("destinatario").textContent = datos.n;
  $("errorClave").textContent = "";
  const cont = $("casillas");
  cont.replaceChildren();
  [...normalizar(datos.n)].forEach((_, i) => {
    const c = document.createElement("input");
    c.autocomplete = "off";
    c.setAttribute("aria-label", "Letra " + (i + 1));
    cont.appendChild(c);
  });
  mostrar("clave");
  cont.firstChild.focus();
}

// Reparte lo escrito (o pegado) desde la casilla actual
$("casillas").addEventListener("input", e => {
  const cajas = [...$("casillas").children];
  let i = cajas.indexOf(e.target);
  const letras = normalizar(e.target.value);
  e.target.value = "";
  for (const letra of letras) {
    if (i >= cajas.length) break;
    cajas[i++].value = letra;
  }
  cajas[Math.min(i, cajas.length - 1)].focus();
  comprobar(cajas);
});

$("casillas").addEventListener("keydown", e => {
  const anterior = e.target.previousElementSibling;
  if (e.key === "Backspace" && !e.target.value && anterior) {
    e.preventDefault();
    anterior.value = "";
    anterior.focus();
  }
});

$("casillas").addEventListener("focusin", e => e.target.select());

function comprobar(cajas) {
  if (cajas.some(c => !c.value)) return;
  if (cajas.map(c => c.value).join("") === normalizar(cartaActual.n)) {
    abrirSobre();
  } else {
    $("errorClave").textContent = "Mmm, ese no es. Mira el nombre de arriba.";
    $("casillas").classList.add("mal");
    setTimeout(() => {
      $("casillas").classList.remove("mal");
      cajas.forEach(c => (c.value = ""));
      cajas[0].focus();
    }, 500);
  }
}

/* Sonido de "cofre abierto" (melodía original) */
let efectos = null;
function prepararSonido() {
  efectos = efectos || new AudioContext();
  efectos.resume();
}
// El navegador solo permite audio después de tocar o teclear algo
document.addEventListener("pointerdown", prepararSonido);
document.addEventListener("keydown", prepararSonido);

function sonarCofre() {
  prepararSonido();
  const inicio = efectos.currentTime + 0.5; // suena al abrirse el sobre
  // [frecuencia, momento, duración]
  [[523, 0, .12], [659, .12, .12], [784, .24, .12], [1047, .36, .12],
   [988, .54, .14], [1175, .68, .14], [1568, .82, .7]].forEach(([f, cuando, dura]) => {
    const osc = efectos.createOscillator();
    const vol = efectos.createGain();
    osc.type = "square"; // timbre de videojuego de 8 bits
    osc.frequency.value = f;
    vol.gain.setValueAtTime(0.05, inicio + cuando);
    vol.gain.exponentialRampToValueAtTime(0.001, inicio + cuando + dura);
    osc.connect(vol).connect(efectos.destination);
    osc.start(inicio + cuando);
    osc.stop(inicio + cuando + dura);
  });
}

/* Sobre y carta */
let esperas = [];
function abrirSobre() {
  esperas.forEach(clearTimeout);
  $("texto").textContent = cartaActual.m;
  $("papel").hidden = true;
  $("sobre").hidden = false;
  $("sobre").classList.remove("abierto");
  mostrar("carta");
  sonarCofre();
  esperas = [
    setTimeout(() => $("sobre").classList.add("abierto"), 500),
    setTimeout(() => {
      $("sobre").hidden = true;
      $("papel").hidden = false;
    }, 1800),
  ];
}

/* Navegación */
document.querySelectorAll("[data-ir]").forEach(boton => {
  boton.addEventListener("click", () => {
    if (location.hash) history.replaceState(null, "", location.href.split("#")[0]);
    mostrar(boton.dataset.ir);
  });
});

// Si se abre un link de carta, va directo a las casillas
function revisarLink() {
  if (!location.hash.startsWith("#c=")) return;
  const datos = decodificar(location.hash);
  if (datos) pedirNombre(datos);
  else {
    mostrar("leer");
    $("errorLeer").textContent = "Ese link no es válido o está incompleto.";
  }
}
addEventListener("hashchange", revisarLink);
revisarLink();

/* Música: "Jingle Bells" (dominio público) generada por el navegador */
const NOTAS = { E: 329.63, G: 392.0, C: 261.63, D: 293.66, F: 349.23 };
const MELODIA = ("E E E2 E E E2 E G C D E4 F F F F F E E E E D D E D2 G2 " +
                 "E E E2 E E E2 E G C D E4 F F F F F E E E G G F D C4")
  .split(" ").map(n => [NOTAS[n[0]], Number(n.slice(1) || 1)]);
let audio = null, reloj = null, indice = 0;

function tocar() {
  const [frecuencia, duracion] = MELODIA[indice];
  indice = (indice + 1) % MELODIA.length;
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const vol = audio.createGain();
  osc.type = "triangle";
  osc.frequency.value = frecuencia * 2;
  vol.gain.setValueAtTime(0.06, t);
  vol.gain.exponentialRampToValueAtTime(0.001, t + duracion * 0.28);
  osc.connect(vol).connect(audio.destination);
  osc.start(t);
  osc.stop(t + duracion * 0.28);
  reloj = setTimeout(tocar, duracion * 300);
}

$("musica").addEventListener("click", () => {
  const encender = reloj === null;
  if (encender) {
    audio = audio || new AudioContext();
    audio.resume();
    indice = 0;
    tocar();
  } else {
    clearTimeout(reloj);
    reloj = null;
  }
  $("musica").textContent = "♪ Música: " + (encender ? "sí" : "no");
  $("musica").setAttribute("aria-pressed", encender);
});
