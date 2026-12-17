(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var PUBLISHED = JSON.parse($("#boletin").textContent);
  var GEO = JSON.parse($("#geo").textContent);
  var B = PUBLISHED;          // datos que se muestran (publicados o borrador)
  var draft = null;           // borrador del editor
  var ui = { capa: "lluvias", dep: null, publico: "hogar" };

  /* ---------- Contenido fijo ---------- */
  var ESTADOS = [
    { id: "alerta_nina", corto: "Alerta La Niña", color: "#1F5FA8", expl: "La Niña costera (mar más frío de lo normal) ya está presente o es muy probable que continúe." },
    { id: "vigilancia_nina", corto: "Vigilancia La Niña", color: "#4C9BD6", expl: "Es probable que se forme La Niña costera. Se vigila de cerca." },
    { id: "no_activo", corto: "No activo", color: "#6B7380", expl: "El mar frente a la costa está en condiciones normales o se espera que lo esté." },
    { id: "vigilancia_nino", corto: "Vigilancia El Niño", color: "#E07A10", expl: "Es probable que se forme El Niño costero. Es momento de prepararse." },
    { id: "alerta_nino", corto: "Alerta El Niño", color: "#DA291C", expl: "El Niño costero ya está presente o es muy probable que continúe. Es momento de actuar." }
  ];
  var MAGN = [
    { id: "debil", nombre: "Débil", rango: "0,5 a 1,3 °C", color: "var(--m-debil)" },
    { id: "moderada", nombre: "Moderada", rango: "1,3 a 2,1 °C", color: "var(--m-moderada)" },
    { id: "fuerte", nombre: "Fuerte", rango: "2,1 a 3,5 °C", color: "var(--m-fuerte)" },
    { id: "extraordinaria", nombre: "Extraordinaria", rango: "3,5 °C o más", color: "var(--m-extra)" }
  ];
  var FC_CATS = [
    { id: "fria", nombre: "Fría (La Niña)", color: "var(--m-fria)" },
    { id: "neutral", nombre: "Normal", color: "var(--m-neutral)" },
    { id: "debil", nombre: "Débil", color: "var(--m-debil)" },
    { id: "moderada", nombre: "Moderada", color: "var(--m-moderada)" },
    { id: "fuerte", nombre: "Fuerte", color: "var(--m-fuerte)" },
    { id: "extraordinaria", nombre: "Extraordinaria", color: "var(--m-extra)" }
  ];
  var CAPAS = {
    lluvias: { nombre: "Lluvias, huaicos y ríos", alto: "var(--lv-alto)", medio: "var(--lv-medio)", altoTxt: "Atención alta", medioTxt: "Atención media" },
    agua: { nombre: "Falta de agua", alto: "var(--lv-agua-alto)", medio: "var(--lv-agua-medio)", altoTxt: "Atención alta", medioTxt: "Atención media" },
    calor: { nombre: "Calor", alto: "var(--lv-alto)", medio: "var(--lv-medio)", altoTxt: "Calor muy alto", medioTxt: "Calor alto" }
  };
  var NOMBRES_DEP = { "AMAZONAS": "Amazonas", "ANCASH": "Áncash", "APURIMAC": "Apurímac", "AREQUIPA": "Arequipa", "AYACUCHO": "Ayacucho", "CAJAMARCA": "Cajamarca", "CALLAO": "Callao", "CUSCO": "Cusco", "HUANCAVELICA": "Huancavelica", "HUANUCO": "Huánuco", "ICA": "Ica", "JUNIN": "Junín", "LA LIBERTAD": "La Libertad", "LAMBAYEQUE": "Lambayeque", "LIMA": "Lima", "LORETO": "Loreto", "MADRE DE DIOS": "Madre de Dios", "MOQUEGUA": "Moquegua", "PASCO": "Pasco", "PIURA": "Piura", "PUNO": "Puno", "SAN MARTIN": "San Martín", "TACNA": "Tacna", "TUMBES": "Tumbes", "UCAYALI": "Ucayali" };
  // Ríos del Perú → departamento(s) por donde corren. Solo sirve para ubicar en el mapa los ríos que nombra el comunicado; nunca agrega ríos que el comunicado no menciona.
  var RIO_DEP = {
    "zarumilla": ["Zarumilla", "TUMBES"], "tumbes": ["Tumbes", "TUMBES"], "chira": ["Chira", "PIURA"], "piura": ["Piura", "PIURA"],
    "la leche": ["La Leche", "LAMBAYEQUE"], "motupe": ["Motupe", "LAMBAYEQUE"], "chancay-lambayeque": ["Chancay-Lambayeque", "LAMBAYEQUE", "CAJAMARCA"], "reque": ["Reque", "LAMBAYEQUE"], "zana": ["Zaña", "LAMBAYEQUE", "CAJAMARCA"],
    "jequetepeque": ["Jequetepeque", "LA LIBERTAD", "CAJAMARCA"], "chicama": ["Chicama", "LA LIBERTAD"], "moche": ["Moche", "LA LIBERTAD"], "viru": ["Virú", "LA LIBERTAD"], "chao": ["Chao", "LA LIBERTAD"],
    "santa": ["Santa", "ANCASH", "LA LIBERTAD"], "lacramarca": ["Lacramarca", "ANCASH"], "nepena": ["Nepeña", "ANCASH"], "casma": ["Casma", "ANCASH"], "huarmey": ["Huarmey", "ANCASH"], "fortaleza": ["Fortaleza", "ANCASH", "LIMA"],
    "pativilca": ["Pativilca", "LIMA", "ANCASH"], "supe": ["Supe", "LIMA"], "huaura": ["Huaura", "LIMA"], "chancay-huaral": ["Chancay-Huaral", "LIMA"], "chillon": ["Chillón", "LIMA", "CALLAO"], "rimac": ["Rímac", "LIMA", "CALLAO"],
    "lurin": ["Lurín", "LIMA"], "mala": ["Mala", "LIMA"], "omas": ["Omas", "LIMA"], "canete": ["Cañete", "LIMA"],
    "san juan": ["San Juan", "ICA"], "pisco": ["Pisco", "ICA", "HUANCAVELICA"], "ica": ["Ica", "ICA"], "grande": ["Grande", "ICA"], "acari": ["Acarí", "AREQUIPA"], "yauca": ["Yauca", "AREQUIPA", "AYACUCHO"],
    "ocona": ["Ocoña", "AREQUIPA"], "camana": ["Camaná", "AREQUIPA"], "majes": ["Majes", "AREQUIPA"], "colca": ["Colca", "AREQUIPA"], "chili": ["Chili", "AREQUIPA"], "quilca": ["Quilca", "AREQUIPA"], "tambo": ["Tambo", "AREQUIPA", "MOQUEGUA"],
    "moquegua": ["Moquegua", "MOQUEGUA"], "osmore": ["Osmore", "MOQUEGUA"], "ilo": ["Ilo", "MOQUEGUA"], "locumba": ["Locumba", "TACNA"], "sama": ["Sama", "TACNA"], "caplina": ["Caplina", "TACNA"],
    "vilcanota": ["Vilcanota", "CUSCO"], "urubamba": ["Urubamba", "CUSCO"], "apurimac": ["Apurímac", "APURIMAC", "CUSCO", "AYACUCHO"], "pampas": ["Pampas", "AYACUCHO", "APURIMAC"], "mantaro": ["Mantaro", "JUNIN", "HUANCAVELICA", "AYACUCHO"],
    "huallaga": ["Huallaga", "HUANUCO", "SAN MARTIN", "LORETO"], "maranon": ["Marañón", "LORETO", "AMAZONAS", "CAJAMARCA"], "ucayali": ["Ucayali", "UCAYALI", "LORETO"], "amazonas": ["Amazonas", "LORETO"],
    "napo": ["Napo", "LORETO"], "putumayo": ["Putumayo", "LORETO"], "madre de dios": ["Madre de Dios", "MADRE DE DIOS"], "inambari": ["Inambari", "MADRE DE DIOS", "PUNO"], "tambopata": ["Tambopata", "MADRE DE DIOS"],
    "ramis": ["Ramis", "PUNO"], "ilave": ["Ilave", "PUNO"], "coata": ["Coata", "PUNO"], "huancane": ["Huancané", "PUNO"], "crisnejas": ["Crisnejas", "CAJAMARCA"], "cajamarquino": ["Cajamarquino", "CAJAMARCA"]
  };
  function sinTilde(t) { return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim(); }
  function nombreRio(t) { return String(t || "").replace(/^\s*r[ií]os?\s+/i, "").trim(); }
  // Lista de ríos del comunicado como [{nombre, deps}], aceptando el formato antiguo (solo nombres).
  function riosLista(lista) {
    var out = [], vistos = {};
    (Array.isArray(lista) ? lista : []).forEach(function (r) {
      var nombre = nombreRio(typeof r === "string" ? r : r && r.nombre); if (!nombre) return;
      var deps = (r && Array.isArray(r.deps) ? r.deps : []).map(function (d) { return sinTilde(d).toUpperCase(); }).filter(function (d) { return NOMBRES_DEP[d]; });
      var t = RIO_DEP[sinTilde(nombre)];
      if (!deps.length && t) deps = t.slice(1);
      var key = sinTilde(nombre);
      if (vistos[key]) { deps.forEach(function (d) { if (vistos[key].deps.indexOf(d) < 0) vistos[key].deps.push(d); }); return; }
      vistos[key] = { nombre: t ? t[0] : nombre, deps: deps }; out.push(vistos[key]);
    });
    return out;
  }
  // Ríos por departamento: los de la lista del comunicado y los que nombra la nota de ese departamento.
  function riosDe(dep) {
    var res = [], ya = {};
    function add(n) { var k = sinTilde(n); if (!ya[k]) { ya[k] = 1; res.push(n); } }
    riosLista(B.rios_vigilar).forEach(function (r) { if (r.deps.indexOf(dep) >= 0) add(r.nombre); });
    var nota = sinTilde(((B.mapa || {}).notas || {})[dep]);
    (nota.match(/\brios?\s[^.;]*/g) || []).forEach(function (seg) {
      Object.keys(RIO_DEP).forEach(function (k) {
        if (RIO_DEP[k].indexOf(dep) > 0 && new RegExp("(^|[^a-z])" + k.replace(/-/g, "\\-") + "([^a-z]|$)").test(seg.slice(3))) add(RIO_DEP[k][0]);
      });
    });
    return res;
  }

  var PUBLICOS = {
    hogar: { nombre: "Mi hogar", antes: [
      "Revisa el techo: que tenga pendiente para que el agua escurra y no se acumule.",
      "Limpia canaletas, desagües y acequias cercanas. No arrojes basura ni desmonte a los cauces.",
      "Averigua si tu casa está cerca de un río o una quebrada seca. Si es así, conoce tu ruta a una zona segura.",
      "Prepara la mochila de emergencia y acuerda un punto de reunión con tu familia.",
      "Guarda documentos importantes en una bolsa plástica cerrada.",
      "Pregunta en tu municipalidad por los mapas de peligro y el plan ante lluvias de tu distrito."
    ], durante: [
      "Aléjate de ríos, quebradas y laderas. Un cauce seco puede llenarse en minutos (huaico).",
      "No cruces calles inundadas ni ríos, ni a pie ni en vehículo.",
      "Si entra agua a tu casa, corta la luz desde la llave general.",
      "Escucha la radio o los canales oficiales y sigue las indicaciones de las autoridades.",
      "Con calor extremo: toma agua seguido y evita el sol entre las 10 a. m. y las 4 p. m."
    ], despues: [
      "Hierve o clora el agua antes de tomarla.",
      "Elimina el agua estancada en llantas, baldes y botellas: ahí nace el zancudo del dengue.",
      "Revisa paredes y techos antes de volver a entrar a tu casa.",
      "Reporta daños y personas afectadas a tu municipalidad."
    ] },
    salud: { nombre: "Salud y dengue", antes: [
      "Tapa bien los recipientes donde guardas agua.",
      "Lava con escobilla y cambia el agua de floreros y bebederos de animales cada 3 días.",
      "Usa mosquiteros y repelente, sobre todo con niños, gestantes y adultos mayores.",
      "Ten a mano suero oral y tus medicinas de uso diario."
    ], durante: [
      "Con calor: toma agua aunque no tengas sed y usa ropa ligera y sombrero.",
      "Nunca dejes a niños, adultos mayores ni mascotas dentro de un vehículo cerrado.",
      "Si tienes fiebre, dolor de cuerpo o de ojos, ve al establecimiento de salud. No te automediques."
    ], despues: [
      "Sigue eliminando criaderos de zancudos en tu casa y tu barrio.",
      "Consume solo alimentos bien cocidos y agua segura.",
      "Vigila signos de alarma del dengue: dolor fuerte de barriga, vómitos o sangrado. Acude de inmediato."
    ] },
    agricultor: { nombre: "Agricultor y ganadero", antes: [
      "Consulta los pronósticos del SENAMHI y a tu agencia agraria antes de sembrar.",
      "Limpia drenes y canales de riego; refuerza bordos y defensas ribereñas.",
      "Protege semilleros, almacenes y forraje del exceso de agua o del calor.",
      "En la sierra sur, planifica el riego por turnos y almacena agua de lluvia."
    ], durante: [
      "Lleva el ganado a zonas altas y seguras, lejos de quebradas.",
      "Vigila plagas y enfermedades: aumentan con el calor y la humedad.",
      "Evita trabajar en el campo en las horas de más calor."
    ], despues: [
      "Evalúa y reporta los daños a tu agencia agraria.",
      "Pregunta si tu zona tiene seguro agrario y cómo acceder a él.",
      "Recupera drenes y canales antes de la siguiente lluvia."
    ] },
    pescador: { nombre: "Pescador", antes: [
      "Revisa motor, chalecos salvavidas, radio y luces de tu embarcación.",
      "Infórmate de los avisos de oleaje de la Marina de Guerra y de tu capitanía de puerto.",
      "Respeta las vedas y tallas mínimas: la anchoveta está mayormente juvenil."
    ], durante: [
      "No salgas al mar con aviso de oleaje anómalo.",
      "Aprovecha especies de aguas cálidas (bonito, perico, atún, barrilete) cumpliendo las normas.",
      "Mantén comunicación con tierra durante toda la faena."
    ], despues: [
      "Revisa daños en muelles y desembarcaderos antes de usarlos.",
      "Reporta pérdidas de equipos o embarcaciones a tu gremio y a la autoridad."
    ] },
    colegio: { nombre: "Colegio", antes: [
      "Actualiza el plan de gestión del riesgo del colegio y las rutas de evacuación.",
      "Revisa techos, canaletas y desagües del local escolar.",
      "Organiza simulacros y enseña a los alumnos cómo evitar el dengue.",
      "Asegura agua segura, sombra y tiempo para hidratarse."
    ], durante: [
      "Ajusta horarios y actividades al aire libre en días de calor extremo.",
      "Sigue las indicaciones de las autoridades educativas y de la municipalidad."
    ], despues: [
      "Revisa la infraestructura antes de reanudar clases.",
      "Elimina charcos y criaderos de zancudos dentro del colegio."
    ] },
    municipio: { nombre: "Municipalidad", antes: [
      "Convoca al grupo de trabajo y a la plataforma de defensa civil para gestión del riesgo.",
      "Limpia y descolmata cauces, drenes y quebradas; prioriza los ríos que señala el comunicado.",
      "Usa los escenarios de riesgo de CENEPRED (SIGRID) y el Visor INDECI para ubicar a la población expuesta.",
      "Actualiza el plan de contingencia ante lluvias, identifica albergues y bienes de ayuda humanitaria.",
      "Organiza campañas contra el dengue y difunde avisos en lenguaje sencillo."
    ], durante: [
      "Activa el COE local y el monitoreo de ríos y quebradas.",
      "Comunica alertas por radio, perifoneo y redes; prioriza a personas vulnerables.",
      "Coordina la evacuación preventiva de zonas en peligro."
    ], despues: [
      "Realiza la evaluación de daños y necesidades (EDAN) y repórtala.",
      "Restablece agua segura y servicios básicos; controla vectores."
    ] }
  };
  var CHECK = [
    ["agua", "Agua: 2 litros por persona al día, para 3 días"],
    ["comida", "Alimentos que no se malogran (enlatados, galletas)"],
    ["botiquin", "Botiquín y medicinas personales"],
    ["linterna", "Linterna, radio a pilas y pilas de repuesto"],
    ["docs", "Copias de documentos en bolsa plástica"],
    ["dinero", "Algo de dinero en efectivo"],
    ["abrigo", "Abrigo, poncho impermeable y artículos de higiene"],
    ["silbato", "Silbato y cargador o batería externa"],
    ["punto", "Punto de reunión familiar acordado"],
    ["ruta", "Ruta a zona segura conocida por todos"],
    ["techo", "Techo, canaletas y desagües revisados"],
    ["recip", "Recipientes de agua tapados (contra el dengue)"]
  ];
  var CONTACTOS = [
    ["105", "Policía Nacional"], ["116", "Bomberos"], ["106", "SAMU (urgencias médicas)"],
    ["115", "Defensa Civil"], ["119", "Mensaje de voz en emergencias"], ["911", "Número único (en prueba en Lima y Callao)"]
  ];
  var ENLACES = [
    ["https://enfen.imarpe.gob.pe/", "ENFEN", "Comunicados oficiales sobre El Niño y La Niña"],
    ["https://www.senamhi.gob.pe/", "SENAMHI", "Avisos meteorológicos y pronósticos"],
    ["https://sigrid.cenepred.gob.pe/sigridv3/", "SIGRID – CENEPRED", "Mapas y escenarios de riesgo"],
    ["https://geo.indeci.gob.pe/visorindeci/", "Visor INDECI", "Mapa de emergencias y peligros"],
    ["https://www.gob.pe/indeci", "INDECI", "Preparación y respuesta ante emergencias"],
    ["https://www.dhn.mil.pe/", "Marina de Guerra – DHN", "Avisos de oleaje y del mar"]
  ];
  var GLOSARIO = [
    ["ENFEN", "Comisión del Estado que estudia El Niño en el Perú. La integran instituciones como IMARPE, SENAMHI, IGP, la Marina de Guerra (DHN), ANA, INDECI y CENEPRED."],
    ["El Niño costero", "Calentamiento del mar frente a la costa del Perú y Ecuador (región Niño 1+2). Es el que más afecta a nuestra costa."],
    ["El Niño (Pacífico central)", "Calentamiento del mar en el centro del océano Pacífico (región Niño 3.4). Cambia el clima en muchos países."],
    ["La Niña", "Lo contrario de El Niño: el mar se enfría más de lo normal."],
    ["Anomalía", "Diferencia con lo normal. Una anomalía de +2 °C significa que el mar está 2 grados más caliente que su promedio."],
    ["ICEN", "Índice Costero El Niño. Promedio de tres meses de la anomalía del mar en la región Niño 1+2. Con él se mide la fuerza de El Niño costero."],
    ["RONI", "Índice que mide la fuerza de El Niño en el Pacífico central (región Niño 3.4)."],
    ["Magnitud", "Qué tan fuerte es el evento: débil, moderada, fuerte o extraordinaria."],
    ["Vigilancia", "Estado del sistema de alerta: es probable que se forme El Niño o La Niña costera."],
    ["Alerta", "Estado del sistema de alerta: el evento ya está presente o es muy probable que continúe."],
    ["Caudal", "Cantidad de agua que lleva un río."],
    ["Huaico", "Flujo violento de lodo y piedras que baja por una quebrada cuando llueve fuerte."],
    ["Quebrada", "Cauce que pasa seco casi todo el año y que puede activarse con lluvias intensas."],
    ["Embalse o represa", "Lugar donde se almacena agua de los ríos para consumo, riego o energía."],
    ["Onda Kelvin", "Ola gigante y lenta dentro del océano que lleva agua caliente de oeste a este y puede calentar nuestro mar."]
  ];

  /* ---------- Utilidades ---------- */
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function fechaLarga(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    return m ? (+m[3]) + " de " + MESES[+m[2] - 1] + " de " + m[1] : (iso || "");
  }
  function hoyISO() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function estadoDe(id) { return ESTADOS.filter(function (e) { return e.id === id; })[0] || ESTADOS[2]; }
  var ICONS = {
    lluvias: '<path d="M7 15a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 7.5a3.75 3.75 0 0 1 .5 7.5z"/><path d="M8 18l-1 2M12 18l-1 2M16 18l-1 2"/>',
    rios: '<path d="M3 8c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 13c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 18c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>',
    calor: '<path d="M12 3v11.5a3.5 3.5 0 1 0 .01 0"/><path d="M10 14.5V5a2 2 0 0 1 4 0v9.5"/><path d="M17 6h3M17 10h2"/>',
    agua: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M4 4l16 16"/>',
    embalses: '<path d="M3 20h18M5 20V9l14-3v14"/><path d="M8 13h8M8 16h8"/>',
    agricultura: '<path d="M12 21v-9"/><path d="M12 12c0-4 3-7 7-7 0 4-3 7-7 7zM12 14c0-3-2.5-5.5-6-5.5 0 3 2.5 5.5 6 5.5z"/>',
    pesca: '<path d="M3 12c3-4 8-5 12-2l4-3v10l-4-3c-4 3-9 2-12-2z"/><circle cx="8" cy="11" r=".8"/>',
    salud: '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>',
    otro: '<circle cx="12" cy="12" r="8"/><path d="M12 8v5M12 16h.01"/>'
  };
  function icon(t) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[t] || ICONS.otro) + "</svg>"; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  /* ---------- Proyecciones simples ---------- */
  function pathFrom(rings, proj) {
    return rings.map(function (r) {
      return "M" + r.map(function (p) { var q = proj(p[0], p[1]); return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join("L") + "Z";
    }).join("");
  }
  var PERU_PROJ = (function () {
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    Object.keys(GEO.peru).forEach(function (k) { GEO.peru[k].forEach(function (r) { r.forEach(function (p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }); }); });
    var kx = Math.cos((minY + maxY) / 2 * Math.PI / 180), W = 420, pad = 8;
    var s = (W - 2 * pad) / ((maxX - minX) * kx), H = Math.round((maxY - minY) * s + 2 * pad);
    return { W: W, H: H, f: function (x, y) { return [pad + (x - minX) * kx * s, pad + (maxY - y) * s]; } };
  })();

  /* ---------- Render ---------- */
  function render() {
    $("#app").innerHTML = [
      editorBarHTML(), editorHTML(), topbarHTML(), heroHTML(),
      '<main>', resumenHTML(), impactosHTML(), mapaHTML(), pronosticoHTML(), ninoHTML(), accionesHTML(), planHTML(), contactosHTML(), glosarioHTML(), "</main>",
      footerHTML()
    ].join("");
    bind();
    pintarMapa();
  }

  function topbarHTML() {
    return '<header class="topbar"><div class="wrap"><a class="brand" href="#inicio"><span class="logo" role="img" aria-label="DRPERU International"></span><span class="brand-name">El Niño en Simple</span></a>' +
      '<nav class="nav" aria-label="Secciones"><a href="#resumen">Resumen</a><a href="#mapa">Mapa</a><a href="#pronostico">Pronóstico</a><a href="#que-es">¿Qué es?</a><a href="#que-hacer">Qué hacer</a><a href="#emergencias">Emergencias</a></nav></div></header>';
  }

  function heroHTML() {
    var st = estadoDe(B.estado);
    var ladder = ESTADOS.map(function (e) { return '<div class="' + (e.id === st.id ? "on" : "") + '"' + (e.id === st.id ? ' style="--st:' + e.color + '"' : "") + ">" + esc(e.corto) + "</div>"; }).join("");
    var mi = MAGN.map(function (m) { return m.id; }).indexOf(B.magnitud_actual);
    var thermo = MAGN.map(function (m, i) { return '<span class="' + (i === mi ? "on" : "") + '" style="background:' + m.color + '"></span>'; }).join("");
    var names = MAGN.map(function (m) { return "<div><b>" + m.nombre + "</b>" + m.rango + "</div>"; }).join("");
    var proximo = B.proximo_comunicado ? (B.proximo_comunicado < hoyISO()
      ? "<span>Este comunicado puede estar desactualizado. <a href=\"https://enfen.imarpe.gob.pe/\" target=\"_blank\" rel=\"noopener\">Revisa el más reciente en ENFEN</a></span>"
      : "<span>Próximo comunicado: <strong>" + esc(fechaLarga(B.proximo_comunicado)) + "</strong></span>") : "";
    return '<div class="hero" id="inicio"><div class="wrap"><div>' +
      '<div class="eyebrow">Comunicado Oficial ENFEN N.° ' + esc(B.numero) + " explicado en simple</div>" +
      "<h1>" + esc(B.titular_simple) + "</h1>" +
      '<p class="lead">' + esc(B.en_una_frase) + "</p>" +
      '<div class="meta-row"><span>Emitido el <strong>' + esc(fechaLarga(B.fecha)) + "</strong></span>" + proximo +
      (B.fuente_url ? '<span><a href="' + esc(B.fuente_url) + '" target="_blank" rel="noopener">Ver comunicado oficial</a></span>' : "") + "</div></div>" +
      '<div class="status-card" style="--st:' + st.color + '"><div class="eyebrow">Estado del sistema de alerta</div>' +
      '<div class="status-pill"><span class="dot"></span>' + esc(B.estado_texto || st.corto) + "</div>" +
      '<p class="small" style="color:#E3ECF6">' + esc(st.expl) + "</p>" +
      '<div class="ladder" aria-label="Escala del sistema de alerta">' + ladder + "</div>" +
      '<div class="thermo"><div class="thermo-label">Termómetro del mar: cuánto más caliente que lo normal (fuerza de El Niño costero)</div><div class="thermo-bar">' + thermo + '</div><div class="thermo-names">' + names + "</div>" +
      (mi < 0 ? '<div class="thermo-label">Ahora: sin El Niño costero (' + esc(B.magnitud_actual || "neutral") + ")</div>" : "") + "</div></div></div></div>";
  }

  function resumenHTML() {
    var pr = (B.acciones_prioritarias || []).length ? '<div class="priorities"><h3>Lo más importante ahora</h3><ul>' + B.acciones_prioritarias.map(function (a) { return "<li>" + esc(a) + "</li>"; }).join("") + "</ul></div>" : "";
    return '<section class="block" id="resumen"><div class="wrap"><div class="sec-head"><div class="eyebrow">Resumen</div><h2>¿Qué dice el comunicado?</h2></div>' +
      '<ol class="summary">' + (B.resumen || []).map(function (s) { return "<li><span>" + esc(s) + "</span></li>"; }).join("") + "</ol>" + pr + "</div></section>";
  }

  function impactosHTML() {
    var NV = { alto: "Atención alta", medio: "Atención media", bajo: "Atención baja", info: "Información" };
    return '<section class="block" id="impactos"><div class="wrap"><div class="sec-head"><div class="eyebrow">Qué se espera</div><h2>¿Cómo nos puede afectar?</h2><p>Lo que el ENFEN prevé para los próximos meses, por tema.</p></div><div class="impacts">' +
      (B.impactos || []).map(function (it) {
        return '<article class="impact"><div class="impact-top"><span class="impact-ico">' + icon(it.tipo) + '</span><h3>' + esc(it.titulo) + '</h3></div><span class="chip ' + esc(it.nivel) + '" style="margin-left:0;width:fit-content">' + esc(NV[it.nivel] || it.nivel) + "</span><p>" + esc(it.texto) + "</p></article>";
      }).join("") + "</div></div></section>";
  }

  function mapaHTML() {
    var segs = Object.keys(CAPAS).map(function (k) { return '<button type="button" data-capa="' + k + '" aria-pressed="' + (ui.capa === k) + '">' + CAPAS[k].nombre + "</button>"; }).join("");
    var rios = '<div id="rios-box"></div>';
    return '<section class="block" id="mapa"><div class="wrap"><div class="sec-head"><div class="eyebrow">Mapa</div><h2>¿Qué zonas deben estar más atentas?</h2><p>Toca tu departamento para ver qué dice el comunicado sobre él.</p></div>' +
      '<div class="map-grid"><div><div class="seg" role="group" aria-label="Tema del mapa">' + segs + '</div><div class="map-box"><svg id="peru" viewBox="0 0 ' + PERU_PROJ.W + " " + PERU_PROJ.H + '" role="img" aria-label="Mapa del Perú por departamentos"></svg></div><div class="legend" id="legend"></div></div>' +
      '<div style="display:grid;gap:16px"><div class="dep-info" id="dep-info"></div>' + rios +
      '<p class="note">Mapa de lectura del comunicado elaborado por DRPERU para orientar a la población. No es un mapa oficial de riesgo: para decisiones técnicas usa los escenarios de riesgo de CENEPRED (SIGRID) y los avisos del SENAMHI.</p></div></div></div></section>';
  }

  function pintarMapa() {
    var svg = $("#peru"); if (!svg) return;
    var capa = CAPAS[ui.capa], niveles = (B.mapa && B.mapa[ui.capa]) || {};
    svg.innerHTML = Object.keys(GEO.peru).map(function (k) {
      var lv = niveles[k], fill = lv === "alto" ? capa.alto : lv === "medio" ? capa.medio : "var(--lv-bajo)";
      return '<path class="dep' + (ui.dep === k ? " sel" : "") + '" data-dep="' + k + '" d="' + pathFrom(GEO.peru[k], PERU_PROJ.f) + '" style="fill:' + fill + '" tabindex="0"><title>' + esc(NOMBRES_DEP[k] || k) + "</title></path>";
    }).join("");
    $("#legend").innerHTML = '<span><i style="background:' + capa.alto + '"></i>' + capa.altoTxt + '</span><span><i style="background:' + capa.medio + '"></i>' + capa.medioTxt + '</span><span><i style="background:var(--lv-bajo)"></i>Sin señal especial en el comunicado</span>';
    pintarDep();
  }
  function pintarDep() {
    var box = $("#dep-info"); if (!box) return;
    pintarRios();
    var k = ui.dep;
    if (!k) { box.innerHTML = '<h3>Elige un departamento</h3><p class="muted">Toca el mapa para ver el nivel de atención en lluvias, falta de agua y calor.</p>'; return; }
    var m = B.mapa || {}, txt = { alto: "Alta", medio: "Media" };
    var rows = Object.keys(CAPAS).map(function (c) { var lv = (m[c] || {})[k]; return "<div><span>" + CAPAS[c].nombre + "</span><strong>" + (txt[lv] || "Sin señal especial") + "</strong></div>"; }).join("");
    var nota = (m.notas || {})[k];
    box.innerHTML = '<div class="eyebrow">Departamento</div><h3>' + esc(NOMBRES_DEP[k] || k) + '</h3><div class="dep-levels">' + rows + "</div>" + (nota ? "<p>" + esc(nota) + "</p>" : "");
  }
  function pintarRios() {
    var box = $("#rios-box"); if (!box) return;
    var k = ui.dep, chip = function (n, d) { return "<span>Río " + esc(n) + (d ? " <small>" + esc(d) + "</small>" : "") + "</span>"; };
    if (!k) {
      var todos = riosLista(B.rios_vigilar);
      box.innerHTML = todos.length ? '<h3 style="margin-bottom:8px">Ríos a vigilar</h3><div class="rivers">' + todos.map(function (r) { return chip(r.nombre, r.deps.map(function (d) { return NOMBRES_DEP[d]; }).join(", ")); }).join("") + '</div><p class="muted small" style="margin-top:8px">Toca un departamento para ver solo sus ríos.</p>' : "";
      return;
    }
    var rs = riosDe(k), nom = NOMBRES_DEP[k] || k;
    box.innerHTML = '<h3 style="margin-bottom:8px">Ríos a vigilar en ' + esc(nom) + "</h3>" + (rs.length
      ? '<div class="rivers">' + rs.map(function (n) { return chip(n); }).join("") + "</div>"
      : '<p class="muted small">El comunicado no nombra ríos de ' + esc(nom) + '. Para los ríos de tu zona, revisa los <a href="https://www.senamhi.gob.pe/?p=aviso-hidrologico" target="_blank" rel="noopener">avisos hidrológicos del SENAMHI</a>.</p>');
  }

  function pronosticoHTML() {
    var fc = B.pronostico_costero || [];
    if (!fc.length) return "";
    var cols = fc.map(function (m) {
      var p = m.p || {}, top = FC_CATS.slice().sort(function (a, b) { return (p[b.id] || 0) - (p[a.id] || 0); })[0];
      var segs = FC_CATS.map(function (c) { var v = +p[c.id] || 0; return v ? '<span style="height:' + v + "%;background:" + c.color + '" title="' + c.nombre + ": " + v + '%"></span>' : ""; }).join("");
      return '<div class="fc-col"><div class="fc-top">' + esc(top.nombre) + "<br>" + (p[top.id] || 0) + '%</div><div class="fc-bar" role="img" aria-label="' + esc(m.mes) + ": lo más probable " + esc(top.nombre) + " con " + (p[top.id] || 0) + '%">' + segs + '</div><div class="fc-mes">' + esc(m.mes) + "</div></div>";
    }).join("");
    var leg = FC_CATS.map(function (c) { return '<span><i style="background:' + c.color + '"></i>' + c.nombre + "</span>"; }).join("");
    return '<section class="block" id="pronostico"><div class="wrap"><div class="sec-head"><div class="eyebrow">Pronóstico</div><h2>¿Hasta cuándo durará?</h2><p>Probabilidad, mes a mes, de cada fuerza de El Niño costero según el ENFEN. Arriba de cada barra está lo más probable.</p></div>' +
      '<div class="fc"><div class="fc-grid" style="--n:' + fc.length + '">' + cols + '</div><div class="fc-legend">' + leg + "</div></div>" +
      (B.pronostico_central ? '<p style="margin-top:16px;max-width:70ch"><strong>En el Pacífico central:</strong> ' + esc(B.pronostico_central) + "</p>" : "") + "</div></section>";
  }

  function pacificoSVG() {
    var W = 720, H = 300, x0 = 145, x1 = 300, y0 = 28, y1 = -28;
    var f = function (x, y) { return [(x - x0) / (x1 - x0) * W, (y0 - y) / (y0 - y1) * H]; };
    var land = '<path d="' + pathFrom(GEO.land, f) + '" style="fill:var(--land)"/>';
    var peru = '<path d="' + pathFrom([].concat.apply([], Object.keys(GEO.peru).map(function (k) { return GEO.peru[k].map(function (r) { return r.map(function (p) { return [p[0] + 360, p[1]]; }); }); })), f) + '" style="fill:var(--navy);opacity:.85"/>';
    function box(a, b, c, d, label, color) {
      var p = f(a, b), q = f(c, d);
      return '<rect x="' + p[0] + '" y="' + p[1] + '" width="' + (q[0] - p[0]) + '" height="' + (q[1] - p[1]) + '" style="fill:' + color + ';fill-opacity:.22;stroke:' + color + '" stroke-width="2"/>' +
        '<text x="' + (p[0] + 4) + '" y="' + (p[1] - 6) + '" style="fill:var(--fg);font:600 13px var(--font-display)">' + label + "</text>";
    }
    var eq = f(x0, 0), eq2 = f(x1, 0);
    var ticks = [[160, "160°E"], [180, "180°"], [200, "160°O"], [220, "140°O"], [240, "120°O"], [260, "100°O"], [280, "80°O"]].map(function (t) { var p = f(t[0], y1); return '<text x="' + p[0] + '" y="' + (H - 4) + '" text-anchor="middle" style="fill:var(--muted);font:11px var(--font-body)">' + t[1] + "</text>"; }).join("");
    var lp = f(283, -15.5);
    return '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Mapa del océano Pacífico con las regiones Niño 3.4 y Niño 1+2">' +
      '<rect width="' + W + '" height="' + H + '" style="fill:var(--sea)"/>' + land + peru +
      '<line x1="' + eq[0] + '" y1="' + eq[1] + '" x2="' + eq2[0] + '" y2="' + eq2[1] + '" style="stroke:var(--muted)" stroke-dasharray="4 4" stroke-width="1"/>' +
      '<text x="6" y="' + (eq[1] - 5) + '" style="fill:var(--muted);font:11px var(--font-body)">Ecuador</text>' +
      box(190, 5, 240, -5, "Niño 3.4 (Pacífico central)", "var(--m-moderada)") +
      box(270, 0, 280, -10, "Niño 1+2", "var(--red)") +
      '<text x="' + lp[0] + '" y="' + lp[1] + '" style="fill:var(--fg);font:600 13px var(--font-display)">PERÚ</text>' + ticks + "</svg>";
  }

  function ninoHTML() {
    var filas = MAGN.map(function (m) { return '<tr><td><span class="sw" style="background:' + m.color + '"></span>' + m.nombre + "</td><td>" + m.rango + "</td></tr>"; }).join("");
    return '<section class="block" id="que-es"><div class="wrap"><div class="sec-head"><div class="eyebrow">Para entender</div><h2>¿Qué es El Niño?</h2></div><div class="explain"><div class="prose">' +
      "<p><strong>El Niño es un calentamiento del mar</strong> fuera de lo normal en el océano Pacífico. Cuando el mar frente a nuestra costa se calienta, el aire también se calienta y se forman más nubes de lluvia. Por eso, en la costa norte llueve mucho más de lo habitual, los ríos crecen y se activan quebradas.</p>" +
      "<p>Mientras tanto, en la sierra sur y el altiplano suele llover menos, y puede faltar agua. En el mar, los peces cambian de lugar: la anchoveta se aleja o se profundiza y llegan especies de aguas cálidas.</p>" +
      '<div class="compare"><div><h3>El Niño costero</h3><p>Se mide frente a Perú y Ecuador (región Niño 1+2). Es el que más afecta a la costa peruana: lluvias, huaicos y calor.</p></div><div><h3>El Niño del Pacífico central</h3><p>Se mide en medio del océano (región Niño 3.4). Afecta el clima de todo el planeta y suele traer menos lluvia a nuestra sierra sur.</p></div></div>' +
      "<p>El Niño no es nuevo. Los eventos de 1982-1983 y 1997-1998 fueron extraordinarios y causaron grandes daños. En 2017, un Niño costero provocó inundaciones y huaicos en Piura, Lima y otras regiones. La preparación salva vidas.</p></div>" +
      '<div style="display:grid;gap:14px"><div class="pacific">' + pacificoSVG() + '</div><p class="small muted">Las cajas muestran dónde el ENFEN mide la temperatura del mar para cada tipo de El Niño.</p>' +
      '<div><h3 style="margin-bottom:6px">¿Qué tan fuerte es? (índice ICEN)</h3><table class="scale-table"><thead><tr><th>Magnitud</th><th>Mar más caliente que lo normal</th></tr></thead><tbody>' + filas + '</tbody></table><p class="small muted" style="margin-top:6px">Valores promedio de tres meses en la región Niño 1+2.</p></div></div></div></div></section>';
  }

  function accionesHTML() {
    var tabs = Object.keys(PUBLICOS).map(function (k) { return '<button type="button" role="tab" data-pub="' + k + '" aria-selected="' + (ui.publico === k) + '">' + PUBLICOS[k].nombre + "</button>"; }).join("");
    var p = PUBLICOS[ui.publico];
    function fase(cls, t, sub, arr) { return '<div class="phase ' + cls + '"><h3>' + t + " <small>" + sub + "</small></h3><ul>" + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>"; }
    return '<section class="block" id="que-hacer"><div class="wrap"><div class="sec-head"><div class="eyebrow">Prevención</div><h2>¿Qué puedo hacer?</h2><p>Elige tu caso. Medidas sencillas para antes, durante y después de las lluvias y el calor.</p></div>' +
      '<div class="tabs" role="tablist">' + tabs + '</div><div class="phases" role="tabpanel">' + fase("before", "Antes", "prepárate", p.antes) + fase("during", "Durante", "protégete", p.durante) + fase("after", "Después", "recupérate", p.despues) + "</div></div></section>";
  }

  function planHTML() {
    var st = store("enfen-simple-plan") || {};
    var done = CHECK.filter(function (c) { return st[c[0]]; }).length;
    var items = function (arr) { return arr.map(function (c) { return '<label><input type="checkbox" id="chk-' + c[0] + '" data-chk="' + c[0] + '"' + (st[c[0]] ? " checked" : "") + "><span>" + esc(c[1]) + "</span></label>"; }).join(""); };
    return '<section class="block" id="plan"><div class="wrap"><div class="sec-head"><div class="eyebrow">Mi plan familiar</div><h2>¿Está lista tu familia?</h2><p>Marca lo que ya tienes. Tu avance se guarda solo en este equipo.</p></div>' +
      '<div class="checklist"><h3>Avance: <span id="plan-count">' + done + "</span> de " + CHECK.length + '</h3><div class="progress"><span id="plan-bar" style="width:' + Math.round(done / CHECK.length * 100) + '%"></span></div>' +
      '<div class="plan"><div>' + items(CHECK.slice(0, 8)) + "</div><div>" + items(CHECK.slice(8)) + "</div></div></div></div></section>";
  }

  function contactosHTML() {
    return '<section class="block" id="emergencias"><div class="wrap"><div class="sec-head"><div class="eyebrow">Emergencias</div><h2>Números y fuentes oficiales</h2><p>Llamadas gratuitas desde cualquier teléfono. Anótalos en tu mochila de emergencia.</p></div>' +
      '<div class="contacts">' + CONTACTOS.map(function (c) { return '<div class="contact"><b>' + c[0] + "</b><span>" + esc(c[1]) + "</span></div>"; }).join("") + "</div>" +
      '<div class="links">' + ENLACES.map(function (l) { return '<a href="' + l[0] + '" target="_blank" rel="noopener"><b>' + esc(l[1]) + "</b><span>" + esc(l[2]) + "</span></a>"; }).join("") + "</div></div></section>";
  }

  function glosarioHTML() {
    return '<section class="block" id="glosario"><div class="wrap"><div class="sec-head"><div class="eyebrow">Glosario</div><h2>Palabras que aparecen en los comunicados</h2></div><dl class="glossary">' +
      GLOSARIO.map(function (g) { return "<div><dt>" + esc(g[0]) + "</dt><dd>" + esc(g[1]) + "</dd></div>"; }).join("") + "</dl>" +
      '<div class="share"><a class="btn wa" id="wa" href="' + waLink() + '" target="_blank" rel="noopener">Compartir por WhatsApp</a><button type="button" class="btn" id="copy">Copiar resumen</button><span class="status-line" id="copy-msg" aria-live="polite"></span></div>' +
      '<textarea id="copy-src" readonly hidden></textarea></div></section>';
  }

  function textoCompartir() {
    var t = "El Niño en simple – Comunicado ENFEN N.° " + B.numero + " (" + fechaLarga(B.fecha) + ")\n" +
      "Estado: " + (B.estado_texto || estadoDe(B.estado).corto) + "\n\n" + B.en_una_frase + "\n\n" +
      (B.acciones_prioritarias || []).map(function (a) { return "• " + a; }).join("\n");
    if (B.enlace_app) t += "\n\nMás información: " + B.enlace_app;
    return t + "\n\nEmergencias: 105 Policía · 116 Bomberos · 106 SAMU · 115 Defensa Civil";
  }
  function waLink() { return "https://wa.me/?text=" + encodeURIComponent(textoCompartir()); }

  function footerHTML() {
    return '<footer><div class="wrap"><span class="logo" role="img" aria-label="DRPERU International"></span>' +
      '<p class="disclaimer">Esta página explica en lenguaje sencillo el Comunicado Oficial del ENFEN. No reemplaza al comunicado ni a las indicaciones de las autoridades. Ante una emergencia, sigue siempre las instrucciones de INDECI, tu municipalidad y los canales oficiales.</p>' +
      "<p>Elaborado por DRPERU International · <a href=\"https://www.drperu-international.com\" target=\"_blank\" rel=\"noopener\">www.drperu-international.com</a> · Datos: ENFEN, comunicado N.° " + esc(B.numero) + "</p></div></footer>";
  }

  /* ---------- Eventos ---------- */
  function bind() {
    $$("[data-capa]").forEach(function (b) { b.onclick = function () { ui.capa = b.dataset.capa; $$("[data-capa]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); pintarMapa(); }; });
    var svg = $("#peru");
    if (svg) {
      var pick = function (e) { var t = e.target.closest("[data-dep]"); if (!t) return; ui.dep = t.dataset.dep; $$(".dep", svg).forEach(function (p) { p.classList.toggle("sel", p === t); }); pintarDep(); };
      svg.addEventListener("click", pick);
      svg.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(e); } });
    }
    $$("[data-pub]").forEach(function (b) { b.onclick = function () { ui.publico = b.dataset.pub; var sec = $("#que-hacer"); sec.outerHTML = accionesHTML(); bind(); }; });
    $$("[data-chk]").forEach(function (c) {
      c.onchange = function () {
        var st = store("enfen-simple-plan") || {}; st[c.dataset.chk] = c.checked; store("enfen-simple-plan", st);
        var done = CHECK.filter(function (x) { return st[x[0]]; }).length;
        $("#plan-count").textContent = done; $("#plan-bar").style.width = Math.round(done / CHECK.length * 100) + "%";
      };
    });
    var copy = $("#copy");
    if (copy) copy.onclick = function () {
      var txt = textoCompartir(), msg = $("#copy-msg");
      var fallback = function () { var ta = $("#copy-src"); ta.hidden = false; ta.value = txt; ta.style.width = "100%"; ta.style.minHeight = "140px"; ta.select(); msg.textContent = "Selecciona el texto y cópialo."; };
      try { navigator.clipboard.writeText(txt).then(function () { msg.textContent = "Resumen copiado."; msg.className = "status-line ok"; }, fallback); } catch (e) { fallback(); }
    };
    bindEditor();
  }

  /* =========================================================
     MODO EDITOR (solo para quien puede editar la página)
     ========================================================= */
  var ED = { activo: false, abierto: false, texto: "", imagenes: [], estado: "", err: false, confirmando: false };

  function editorBarHTML() {
    if (!ED.activo) return "";
    return '<div class="editor-bar"><div class="wrap"><span>' + (draft ? '<span class="draft-flag">Vista previa</span>Estás viendo un borrador que <strong>aún no se ha publicado</strong>.' : "<strong>Modo editor.</strong> Solo tú ves esta barra; el público ve la página sin ella.") + "</span>" +
      '<button type="button" class="btn" id="ed-toggle">' + (ED.abierto ? "Cerrar editor" : "Actualizar con un nuevo comunicado") + "</button></div></div>";
  }
  function editorHTML() {
    if (!ED.activo || !ED.abierto) return "";
    var json = draft ? JSON.stringify(draft, null, 2) : "";
    var pubLabel = ED.confirmando ? "Confirmar: publicar para todos" : "Publicar para todos";
    return '<section class="editor" aria-label="Editor del comunicado"><div class="wrap">' +
      '<div class="editor-steps">' +
      '<div class="estep"><h3>1. Carga el comunicado</h3><p class="small muted">Sube el PDF del ENFEN o pega su texto.</p><input type="file" id="ed-pdf" accept="application/pdf"><textarea id="ed-texto" placeholder="O pega aquí el texto del comunicado…">' + esc(ED.texto) + "</textarea>" +
      '<p class="small muted" id="ed-img">' + (ED.imagenes.length ? ED.imagenes.length + " página(s) leídas como imagen para los gráficos." : "") + "</p></div>" +
      '<div class="estep"><h3>2. Convierte con Claude</h3><p class="small muted">Claude lee el comunicado y lo redacta en lenguaje sencillo. Tarda alrededor de un minuto.</p><div class="row"><button type="button" class="btn primary" id="ed-convert">Convertir</button></div><p class="status-line' + (ED.err ? " err" : "") + '" id="ed-status" aria-live="polite">' + esc(ED.estado) + "</p></div>" +
      '<div class="estep"><h3>3. Revisa y publica</h3><p class="small muted">Revisa la vista previa de la página. Puedes corregir los datos aquí y aplicarlos.</p><textarea id="ed-json" spellcheck="false" placeholder="Aquí aparecerán los datos convertidos.">' + esc(json) + "</textarea>" +
      '<div class="row"><button type="button" class="btn" id="ed-apply"' + (draft ? "" : " disabled") + '>Aplicar cambios</button><button type="button" class="btn danger" id="ed-publish"' + (draft ? "" : " disabled") + ">" + pubLabel + '</button><button type="button" class="btn" id="ed-discard"' + (draft ? "" : " disabled") + '>Descartar</button><button type="button" class="btn" id="ed-copyjson"' + (draft ? "" : " disabled") + ">Copiar datos</button></div></div>" +
      "</div></div></section>";
  }
  function setStatus(t, err) { ED.estado = t; ED.err = !!err; var el = $("#ed-status"); if (el) { el.textContent = t; el.className = "status-line" + (err ? " err" : ""); } }

  function bindEditor() {
    if (!ED.activo) return;
    var tg = $("#ed-toggle"); if (tg) tg.onclick = function () { ED.abierto = !ED.abierto; render(); };
    if (!ED.abierto) return;
    $("#ed-texto").oninput = function (e) { ED.texto = e.target.value; };
    $("#ed-pdf").onchange = function (e) { var f = e.target.files && e.target.files[0]; if (f) leerPDF(f); };
    $("#ed-convert").onclick = convertir;
    $("#ed-apply").onclick = function () {
      try { draft = normalizar(JSON.parse($("#ed-json").value)); B = draft; render(); setStatus("Cambios aplicados a la vista previa."); }
      catch (e) { setStatus("Los datos tienen un error de formato: " + e.message, true); }
    };
    $("#ed-discard").onclick = function () { draft = null; B = PUBLISHED; ED.confirmando = false; render(); };
    $("#ed-copyjson").onclick = function () { var ta = $("#ed-json"); try { navigator.clipboard.writeText(ta.value).then(function () { setStatus("Datos copiados."); }, function () { ta.select(); }); } catch (e) { ta.select(); } };
    $("#ed-publish").onclick = publicar;
  }

  function cargarScript(src) {
    return new Promise(function (ok, ko) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { ko(new Error("No se pudo cargar " + src)); }; document.head.appendChild(s); });
  }
  var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  async function leerPDF(file) {
    setStatus("Leyendo el PDF…");
    try {
      if (!window.pdfjsLib) { await cargarScript(PDFJS + "pdf.min.js"); await cargarScript(PDFJS + "pdf.worker.min.js"); }
      var lib = window.pdfjsLib;
      lib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js";
      var pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
      var partes = [], imgs = [];
      for (var i = 1; i <= Math.min(pdf.numPages, 6); i++) {
        var page = await pdf.getPage(i);
        var tc = await page.getTextContent();
        partes.push(tc.items.map(function (it) { return it.str + (it.hasEOL ? "\n" : " "); }).join(""));
        if (i <= 3) {
          var vp = page.getViewport({ scale: 1.6 }), cv = document.createElement("canvas");
          cv.width = vp.width; cv.height = vp.height;
          await page.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
          imgs.push(await new Promise(function (ok) { cv.toBlob(ok, "image/png"); }));
        }
      }
      ED.texto = partes.join("\n\n").replace(/[ \t]+\n/g, "\n").trim();
      ED.imagenes = imgs.filter(Boolean);
      $("#ed-texto").value = ED.texto;
      $("#ed-img").textContent = ED.imagenes.length + " página(s) leídas como imagen para los gráficos.";
      setStatus("PDF leído (" + pdf.numPages + " páginas). Ahora pulsa Convertir.");
    } catch (e) {
      setStatus("No pude leer el PDF aquí. Copia el texto del comunicado y pégalo en el recuadro.", true);
    }
  }

  function prompt(texto) {
    var ejemplo = JSON.parse(JSON.stringify(PUBLISHED)); delete ejemplo.enlace_app; ejemplo.rios_vigilar = riosLista(ejemplo.rios_vigilar);
    return [
      "Eres comunicador de gestión del riesgo de desastres en el Perú. Convierte el Comunicado Oficial del ENFEN que aparece al final en información clara para toda la población (nivel de lectura de secundaria, frases cortas, sin tecnicismos; si usas un término técnico, explícalo).",
      "Reglas:",
      "- No inventes datos. Usa solo lo que dice el comunicado. Si algo no aparece, deja el campo vacío (\"\" o []).",
      "- Responde SOLO con un objeto JSON con exactamente la misma estructura y claves que el EJEMPLO (que es el comunicado anterior ya convertido). No copies sus valores: reemplázalos por los del nuevo comunicado.",
      "- estado: uno de no_activo, vigilancia_nino, alerta_nino, vigilancia_nina, alerta_nina. estado_texto: el texto exacto del comunicado.",
      "- magnitud_actual (El Niño costero ahora o lo más probable este mes): neutral, debil, moderada, fuerte, extraordinaria, o fria si es La Niña.",
      "- fecha y proximo_comunicado en formato AAAA-MM-DD. numero como \"NN-AAAA\".",
      "- resumen: 5 frases sencillas. acciones_prioritarias: 3 a 5 acciones concretas para la población, coherentes con lo que prevé el comunicado.",
      "- pronostico_costero: un elemento por mes con las probabilidades (%) de la región Niño 1+2 leídas del gráfico de barras si se adjunta la imagen; claves fria, neutral, debil, moderada, fuerte, extraordinaria (suma ~100). Si no puedes leerlas con seguridad, deja [].",
      "- rios_vigilar: TODOS los ríos que nombra el comunicado (crecidos, con poca agua o en vigilancia), cada uno como {\"nombre\": \"Rímac\", \"deps\": [\"LIMA\"]} con el o los departamentos por donde corre (claves de la lista del mapa). No agregues ríos que el comunicado no nombra. Si una nota de departamento menciona un río, ese río también va en rios_vigilar.",
      "- impactos: tipo en lluvias, rios, calor, agua, embalses, agricultura, pesca, salud; nivel en alto, medio, bajo, info.",
      "- mapa: niveles \"alto\" o \"medio\" por departamento (claves en MAYÚSCULAS sin tildes, de esta lista: " + Object.keys(NOMBRES_DEP).join(", ") + ") para tres capas: lluvias (lluvias sobre lo normal, ríos crecidos, huaicos), agua (déficit de lluvia, ríos bajos, embalses bajos, racionamiento) y calor (temperaturas sobre lo normal). Omite los departamentos sin señal. notas: una frase por departamento mencionado.",
      "- Equivalencias de regiones: costa norte = TUMBES, PIURA, LAMBAYEQUE, LA LIBERTAD; costa central = ANCASH, LIMA, CALLAO; costa sur = ICA, AREQUIPA, MOQUEGUA, TACNA; sierra norte (occidental) = CAJAMARCA y partes altas de PIURA, LAMBAYEQUE, LA LIBERTAD; sierra central = ANCASH, HUANUCO, PASCO, JUNIN, HUANCAVELICA; sierra sur = AYACUCHO, APURIMAC, CUSCO, AREQUIPA, MOQUEGUA, TACNA, PUNO; selva norte = LORETO, AMAZONAS, SAN MARTIN; selva central = UCAYALI, HUANUCO, PASCO, JUNIN; selva sur = MADRE DE DIOS, CUSCO, PUNO. Un río indica su departamento (p. ej. Rímac → LIMA).",
      "- fuente_url: enlace del PDF si aparece; si no, https://enfen.imarpe.gob.pe/. actualizado: " + hoyISO() + ".",
      "",
      "EJEMPLO:", JSON.stringify(ejemplo),
      "",
      "NUEVO COMUNICADO:", texto
    ].join("\n");
  }

  function normalizar(d) {
    if (!d || typeof d !== "object") throw new Error("La respuesta no es un objeto.");
    var s = function (v) { return typeof v === "string" ? v : v == null ? "" : String(v); };
    var arr = function (v) { return Array.isArray(v) ? v : []; };
    var est = ESTADOS.map(function (e) { return e.id; });
    var out = {
      version: 1, numero: s(d.numero), fecha: s(d.fecha), estado: est.indexOf(d.estado) >= 0 ? d.estado : "no_activo", estado_texto: s(d.estado_texto),
      titular_oficial: s(d.titular_oficial), titular_simple: s(d.titular_simple), en_una_frase: s(d.en_una_frase), magnitud_actual: s(d.magnitud_actual),
      resumen: arr(d.resumen).map(s).filter(Boolean),
      pronostico_costero: arr(d.pronostico_costero).filter(function (m) { return m && m.p; }).map(function (m) { var p = {}; FC_CATS.forEach(function (c) { p[c.id] = Math.max(0, Math.min(100, +m.p[c.id] || 0)); }); return { mes: s(m.mes), p: p }; }),
      pronostico_central: s(d.pronostico_central),
      impactos: arr(d.impactos).map(function (i) { return { tipo: s(i.tipo), nivel: ["alto", "medio", "bajo", "info"].indexOf(i.nivel) >= 0 ? i.nivel : "info", titulo: s(i.titulo), texto: s(i.texto) }; }),
      mapa: { lluvias: {}, agua: {}, calor: {}, notas: {} },
      rios_vigilar: riosLista(d.rios_vigilar),
      acciones_prioritarias: arr(d.acciones_prioritarias).map(s).filter(Boolean),
      proximo_comunicado: s(d.proximo_comunicado), fuente_url: /^https:\/\//.test(s(d.fuente_url)) ? s(d.fuente_url) : "https://enfen.imarpe.gob.pe/",
      actualizado: s(d.actualizado) || hoyISO()
    };
    var m = d.mapa || {};
    ["lluvias", "agua", "calor"].forEach(function (c) { Object.keys(m[c] || {}).forEach(function (k) { var K = k.toUpperCase(); if (NOMBRES_DEP[K] && (m[c][k] === "alto" || m[c][k] === "medio")) out.mapa[c][K] = m[c][k]; }); });
    Object.keys(m.notas || {}).forEach(function (k) { var K = k.toUpperCase(); if (NOMBRES_DEP[K]) out.mapa.notas[K] = s(m.notas[k]); });
    if (d.enlace_app || PUBLISHED.enlace_app) out.enlace_app = s(d.enlace_app || PUBLISHED.enlace_app);
    if (!out.numero || !out.resumen.length) throw new Error("Faltan el número del comunicado o el resumen.");
    return out;
  }

  async function convertir() {
    var texto = ($("#ed-texto").value || "").trim();
    if (texto.length < 200) { setStatus("Pega el texto completo del comunicado o sube el PDF.", true); return; }
    var sample = await window.claude.use("sample");
    if (!sample) { setStatus("La conversión con Claude no está disponible en esta vista. Abre la página desde claude.ai con tu cuenta.", true); return; }
    var btn = $("#ed-convert"); btn.disabled = true;
    setStatus("Claude está leyendo el comunicado…");
    try {
      var opts = { modelTier: "complex", onText: function (u) { setStatus("Redactando… " + u.text.length + " caracteres"); } };
      if (ED.imagenes.length) {
        var lim = null; try { lim = await sample.limits(); } catch (e) { }
        if (lim && lim.images) {
          var imgs = ED.imagenes.filter(function (b) { return b.size <= lim.images.maxInputBytes; }).slice(0, lim.images.maxCount);
          if (imgs.length) opts.images = imgs;
        }
      }
      var res = await sample.json(prompt(texto), opts);
      draft = normalizar(res); B = draft; ED.confirmando = false;
      setStatus("Listo. Revisa la vista previa de la página.");
      render();
      var j = $("#ed-json"); if (j) j.scrollIntoView({ block: "nearest" });
    } catch (e) {
      var c = e && e.code, msg = {
        not_granted: "No diste permiso para usar Claude en esta página.", rate_limited: "Demasiadas solicitudes. Espera un minuto y vuelve a intentar.",
        prompt_too_large: "El comunicado es demasiado largo. Pega solo el texto principal.", invalid_json: "Claude no devolvió datos válidos. Intenta de nuevo."
      }[c] || ("No se pudo convertir: " + (e && e.message ? e.message : "error desconocido"));
      setStatus(msg, true);
      btn.disabled = false;
    }
  }

  async function publicar() {
    if (!draft) return;
    if (!ED.confirmando) { ED.confirmando = true; $("#ed-publish").textContent = "Confirmar: publicar para todos"; setTimeout(function () { ED.confirmando = false; var b = $("#ed-publish"); if (b) b.textContent = "Publicar para todos"; }, 8000); return; }
    ED.confirmando = false;
    var art = await window.claude.use("artifact");
    if (!art) { setStatus("No se puede publicar desde esta vista. Usa «Copiar datos» y pídele a Claude que actualice la página.", true); return; }
    setStatus("Publicando…");
    try { sessionStorage.setItem("enfen-simple-draft", JSON.stringify(draft)); } catch (e) { }
    try {
      await art.publish(construirDocumento(draft));
      try { sessionStorage.removeItem("enfen-simple-draft"); } catch (e) { }
    } catch (e) {
      var c = e && e.code;
      if (c === "conflict") { setStatus("Alguien publicó otra versión hace un momento. La página se recargará con esa versión."); return; }
      if (c === "not_writer" || c === "not_granted" || c === "consent_required") { setStatus("Tu cuenta no puede publicar esta página.", true); return; }
      setStatus("No se pudo publicar desde aquí (" + (c || "error") + "). Usa «Copiar datos» y pídele a Claude que actualice la página.", true);
    }
  }

  var SHELL_HEAD = '<title>El Niño en Simple</title><meta name="claude:viewport-fit-sides" content="cover"><meta name="description" content="El comunicado oficial del ENFEN explicado en lenguaje sencillo, con mapas y medidas de prevención.">' +
    '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700&family=Roboto:wght@400;500;700&display=swap">';
  var RESET = ":root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px/1.4 system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}";
  function jsonTag(id, txt) { return '<script type="application/json" id="' + id + '">' + txt.replace(/</g, "\\u003c") + "<\/script>"; }
  function construirDocumento(data) {
    var first = document.head.querySelector("style"), reset = first && /safe-area-inset/.test(first.textContent) ? first.textContent : RESET;
    return "<!doctype html><html><head><meta charset=utf8><meta name=viewport content=\"width=device-width,initial-scale=1,viewport-fit=cover\"><style>" + reset + "</style></head><body>" +
      SHELL_HEAD +
      '<style id="css">' + $("#css").textContent + "</style>" +
      '<div id="app"></div>' +
      jsonTag("geo", $("#geo").textContent) + jsonTag("boletin", JSON.stringify(data)) +
      '<script id="appjs">' + $("#appjs").textContent + "<\/script></body></html>";
  }

  /* ---------- Arranque ---------- */
  try { var pend = sessionStorage.getItem("enfen-simple-draft"); if (pend) { var pd = JSON.parse(pend); if (pd && pd.numero !== PUBLISHED.numero) { draft = pd; B = pd; } sessionStorage.removeItem("enfen-simple-draft"); } } catch (e) { }
  render();
  if (window.claude && window.claude.use) {
    window.claude.use("user").then(function (user) {
      if (!user) return;
      return user.canEdit().then(function (ok) { if (ok) { ED.activo = true; if (draft) ED.abierto = true; render(); } });
    }).catch(function () { });
  }
})();
