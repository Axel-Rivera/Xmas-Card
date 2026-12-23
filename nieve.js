// Dibuja el paisaje en baja resolución; CSS lo amplía y se ve como pixel art.
(() => {
  const lienzo = document.getElementById("escena");
  const ctx = lienzo.getContext("2d");
  const PIXEL = 4; // tamaño de cada "pixel" en pantalla
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ancho, alto, copos;

  function ajustar() {
    ancho = lienzo.width = Math.ceil(innerWidth / PIXEL);
    alto = lienzo.height = Math.ceil(innerHeight / PIXEL);
    copos = Array.from({ length: Math.round(ancho * alto / 450) }, () => ({
      x: Math.random() * ancho,
      y: Math.random() * alto,
      v: 0.08 + Math.random() * 0.2,
      t: Math.random() < 0.15 ? 2 : 1,
    }));
    dibujar();
  }

  function caja(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function circulo(cx, cy, r, color) {
    for (let y = -r; y <= r; y++) {
      const mitad = Math.floor(Math.sqrt(r * r - y * y));
      caja(cx - mitad, cy + y, mitad * 2 + 1, 1, color);
    }
  }

  function pino(x, base) {
    caja(x - 2, base - 6, 5, 6, "#7a5a44");
    for (let piso = 0; piso < 3; piso++) {
      const y = base - 6 - piso * 9;
      for (let f = 0; f < 12; f++) {
        const mitad = Math.round((12 - f) * (1 - piso * 0.2));
        caja(x - mitad, y - f, mitad * 2 + 1, 1, "#3f7d68");
      }
      const punta = Math.round(12 * (1 - piso * 0.2));
      caja(x - punta, y, 5, 2, "#ffffff");
      caja(x + punta - 4, y, 5, 2, "#ffffff");
    }
  }

  function muneco(x, base) {
    const borde = "#8fb0cc";
    [[base - 9, 10], [base - 23, 7], [base - 34, 5]].forEach(([y, r]) => {
      circulo(x, y, r + 1, borde);
      circulo(x, y, r, "#ffffff");
    });
    caja(x - 6, base - 39, 13, 2, "#24344d");  // sombrero
    caja(x - 4, base - 46, 9, 7, "#24344d");
    caja(x - 2, base - 35, 1, 1, "#24344d");   // ojos
    caja(x + 2, base - 35, 1, 1, "#24344d");
    caja(x, base - 33, 4, 1, "#e28a3b");       // nariz
    caja(x - 5, base - 30, 11, 3, "#b8404a");  // bufanda
    caja(x + 3, base - 27, 3, 6, "#b8404a");
    caja(x, base - 23, 1, 1, "#24344d");       // botones
    caja(x, base - 19, 1, 1, "#24344d");
  }

  function dibujar() {
    caja(0, 0, ancho, alto, "#bfdcf2");
    const suelo = alto - 28;
    for (let x = 0; x < ancho; x++) {
      const loma = Math.round(Math.sin(x / 23) * 5);
      caja(x, suelo - 8 + loma, 1, alto, "#e4f1fa");
      caja(x, suelo + 6 - loma / 2, 1, alto, "#ffffff");
    }
    pino(18, suelo + 8);
    pino(ancho - 16, suelo + 4);
    muneco(ancho - 45, suelo + 18);
    copos.forEach(c => caja(c.x, c.y, c.t, c.t, "#ffffff"));
  }

  function animar() {
    copos.forEach(c => {
      c.y += c.v;
      c.x += Math.sin(c.y / 12) * 0.06;
      if (c.y > alto) { c.y = -2; c.x = Math.random() * ancho; }
    });
    dibujar();
    requestAnimationFrame(animar);
  }

  addEventListener("resize", ajustar);
  ajustar();
  if (!quieto) requestAnimationFrame(animar);
})();
