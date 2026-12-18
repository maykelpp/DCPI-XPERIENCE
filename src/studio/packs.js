// 80 efectos: clásicas (hover), pro (entradas 3D), premium (temas y bucles), ultra (lienzo).
(() => {
  const rows = s => s.trim().split("\n").map(l => l.split("|"));
  self.DCPI_PACKS = {
    c: rows(`Elevar|translate:0 -12px
Acercar|scale:1.08
Alejar|scale:.93
Inclinar izquierda|rotate:-3deg
Inclinar derecha|rotate:3deg
Giro 3D horizontal|rotate:y 18deg
Giro 3D vertical|rotate:x 18deg
Brillo|filter:brightness(1.3)
Color intenso|filter:saturate(2)
Blanco y negro|filter:grayscale(1)
Sombra profunda|box-shadow:0 28px 50px #000c
Aura rosa|box-shadow:0 0 30px #ff2b6e
Aura cian|box-shadow:0 0 30px #00e5ff
Borde neón|outline:3px solid #ff2b6e
Doble borde|outline:6px double #00e5ff
Esquinas redondas|border-radius:36px
Forma orgánica|border-radius:40% 12% 40% 12%
Tono cambiante|filter:hue-rotate(120deg)
Desplazar|translate:14px 0
Salto|scale:1.05;translate:0 -18px`),
    p: rows(`Subida suave|translateY(120px)
Caída|translateY(-120px)
Desde la izquierda|translateX(-220px)
Desde la derecha|translateX(220px)
Zoom de entrada|scale(.4)
Zoom inverso|scale(1.6)
Puerta 3D|perspective(800px) rotateY(80deg)
Puerta inversa|perspective(800px) rotateY(-80deg)
Persiana 3D|perspective(800px) rotateX(85deg)
Desde el fondo|perspective(800px) translateZ(-900px)
Hacia la cámara|perspective(800px) translateZ(350px)
Remolino|rotate(180deg) scale(.2)
Péndulo|rotate(-25deg) translateY(90px)
Cubo|perspective(700px) rotateY(60deg) translateX(150px)
Carta volteada|perspective(900px) rotateY(180deg)
Despliegue|scaleY(.05)
Apertura lateral|scaleX(.05)
Sesgo veloz|skewX(30deg) translateX(-150px)
Túnel|perspective(500px) translateZ(-600px) rotate(40deg)
Vuelo diagonal|translate(-180px,160px) rotate(-15deg)`),
    t: rows(`Carmesí DCPI|#ff1f4b|#ff8a3d
Vacío magenta|#ff2bd6|#6a2bff
Océano|#00c6ff|#0047ab
Matrix|#39ff88|#00401a
Oro|#ffd166|#8a5a00
Hielo|#bfefff|#5b8cff
Lava|#ff4d00|#7a0000
Vaporwave|#ff71ce|#01cdfe
Bosque|#8de58a|#14532d
Galaxia|#b388ff|#ff80ab`),
    l: rows(`Flotar|50%{translate:0 -12px}|4
Respirar|50%{scale:1.04}|4
Balanceo|25%{rotate:1.5deg}75%{rotate:-1.5deg}|5
Pulso de luz|50%{filter:brightness(1.3)}|3
Arcoíris|to{filter:hue-rotate(360deg)}|8
Latido|15%{scale:1.06}30%{scale:1}45%{scale:1.04}|2
Ola 3D|50%{rotate:y 9deg}|6
Cabeceo 3D|50%{rotate:x 9deg}|6
Aura viva|50%{box-shadow:0 0 34px #ff2b6e}|3
Glitch|92%{translate:-7px 0;filter:hue-rotate(90deg)}96%{translate:7px 0}|3`),
    u: rows(`Nieve|❄|#fff|fall|60|14
Lluvia neón|│|#00e5ff|fall|90|16
Matrix|ア|#39ff88|fall|80|16
Confeti|■|rainbow|fall|70|10
Pétalos|✿|#ff9ecb|fall|35|18
Burbujas|○|#bfefff|rise|35|24
Brasas|•|#ff7a18|rise|70|14
Corazones flotantes|♥|#ff2b6e|rise|25|20
Luciérnagas|•|#eaff6b|float|40|18
Estrellas|✦|#fff|float|60|12
Constelación|•|#8b7bff|link|55|10
Red cian|·|#00e5ff|link|70|14
Estela de estrellas|★|rainbow|trail|1|18
Estela de fuego|●|#ff5a1f|trail|2|12
Estela de corazones|♥|#ff2b6e|trail|1|16
Estela de burbujas|○|#7ad7ff|trail|1|20
Fuegos artificiales|✦|rainbow|click|40|16
Explosión de corazones|♥|#ff2b6e|click|24|22
Onda de anillos|○|#00e5ff|click|10|40
Lluvia de notas|♪|#ffd166|click|18|24`)
  };
})();
