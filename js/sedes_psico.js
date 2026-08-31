// sedes_psico.js — Lugares oficiales UPeU Juliaca + imágenes referenciales

window.SEDES_PSICO = {
  JULIACA: {
    label: "UPeU Juliaca",
    lugares: {
      ADMISION: {
        lat: -15.51444182398552,
        lng: -70.17928195247572,
        label: "Oficina de Admisión",
        direccion: "Pab. Admisión - Entrada principal",
        foto: "ADMISION.png",
        aliases: [
          "ADMISION",
          "ADMISIÓN",
          "OFICINA DE ADMISION",
          "OFICINA DE ADMISIÓN",
          "PAB ADMISION",
          "PABELLON ADMISION",
          "ENTRADA PRINCIPAL"
        ]
      },

      CENTRAL_2PISO: {
        lat: -15.514092820286972,
        lng: -70.17994722199245,
        label: "Edificio Central",
        direccion: "Edificio Central - Oficina de Currículo",
        foto: "CENTRAL_2PISO.png",
        aliases: [
          "CENTRAL",
          "EDIFICIO CENTRAL",
          "EDIF CENTRAL",
          "CENTRAL 2PISO",
          "CENTRAL 2 PISO",
          "CENTRAL 3ER PISO",
          "OFICINA DE CURRICULO",
          "OFICINA DE CURRÍCULO",
          "CURRICULO",
          "CURRÍCULO",
          "ESCUELAS DE EDUCACION",
          "ESCUELAS DE EDUCACIÓN"
        ]
      },

      FCE_PAB_E: {
        lat: -15.51524228253715,
        lng: -70.18215308709068,
        label: "Pabellón E",
        direccion: "Facultad de Ciencias Empresariales - Pabellón E",
        foto: "FCE_PAB_E.png",
        aliases: [
          "FCE PAB E",
          "FCE_PAB_E",
          "PABELLON E",
          "PABELLÓN E",
          "PAB E",
          "PABE",
          "FACULTAD DE CIENCIAS EMPRESARIALES",
          "CIENCIAS EMPRESARIALES"
        ]
      },

      GAB_TOPO: {
        lat: -15.514783451957872,
        lng: -70.18117924021448,
        label: "Gabinete de Topografía",
        direccion: "Escuela de Ingeniería Civil - Costado del Centro Médico",
        foto: "GAB_TOPO.png",
        aliases: [
          "GAB TOPO",
          "GAB_TOPO",
          "GABINETE DE TOPOGRAFIA",
          "GABINETE DE TOPOGRAFÍA",
          "TOPOGRAFIA",
          "TOPOGRAFÍA"
        ]
      },

      LAB_AMBIENTAL: {
        lat: -15.514192838945354,
        lng: -70.18051154770559,
        label: "Laboratorio de Monitoreo Ambiental",
        direccion: "Campus Juliaca - Laboratorio Ambiental",
        foto: "LAB_AMBIENTAL.jpeg",
        aliases: [
          "LAB AMBIENTAL",
          "LAB_AMBIENTAL",
          "LABORATORIO AMBIENTAL",
          "LABORATORIO DE MONITOREO AMBIENTAL",
          "MONITOREO AMBIENTAL",
          "AMBIENTAL"
        ]
      },

      LOZAS_DEPORTIVAS: {
        lat: -15.513618671987118,
        lng: -70.17941460700948,
        label: "Lozas Deportivas",
        direccion: "Campus Juliaca - Frente a Admisión",
        foto: "LOZAS_DEPORTIVAS.png",
        aliases: [
          "LOZAS DEPORTIVAS",
          "LOSAS DEPORTIVAS",
          "LOZA DEPORTIVA",
          "LOSA DEPORTIVA",
          "FRENTE A ADMISION",
          "FRENTE A ADMISIÓN"
        ]
      },

      PABELLON_B: {
        lat: -15.514160174654295,
        lng: -70.18156367475204,
        label: "Pabellón B",
        direccion: "Pabellón B - 2°/3° piso",
        foto: "PABELLON_B.png",
        aliases: [
          "PABELLON B",
          "PABELLÓN B",
          "PAB B",
          "PAB. B",
          "PABELLON_B",
          "PABELLON B 2DO PISO",
          "PABELLON B 3ER PISO"
        ]
      },

      PABELLON_F_103_104: {
        lat: -15.514423461522973,
        lng: -70.18025338040987,
        label: "Pabellón F - Salón 103/104",
        direccion: "Pabellón F - Salones 103 y 104",
        foto: "PABELLON_F_103_104.jpeg",
        aliases: [
          "PABELLON F 103",
          "PABELLÓN F 103",
          "PABELLON F 104",
          "PABELLÓN F 104",
          "PABELLON F 103 104",
          "PABELLÓN F 103 104",
          "SALON 103",
          "SALÓN 103",
          "SALON 104",
          "SALÓN 104",
          "AULA 103",
          "AULA 104"
        ]
      },

      PABELLON_F_108: {
        lat: -15.513991853287614,
        lng: -70.18033451723193,
        label: "Pabellón F - Salón 108",
        direccion: "Pabellón F - Salón 108",
        foto: "PABELLON_F_108.jpeg",
        aliases: [
          "PABELLON F 108",
          "PABELLÓN F 108",
          "SALON 108",
          "SALÓN 108",
          "AULA 108"
        ]
      },

      SIMULACION: {
        lat: -15.513938363823778,
        lng: -70.17693696982509,
        label: "Centro de Simulación",
        direccion: "Centro de Simulación",
        foto: "SIMULACION.png",
        aliases: [
          "SIMULACION",
          "SIMULACIÓN",
          "CENTRO DE SIMULACION",
          "CENTRO DE SIMULACIÓN",
          "CAPSI",
          "GESELL",
          "CAMARA GESELL",
          "CÁMARA GESELL"
        ]
      }
    }
  }
};

// Vías internas referenciales
window.SEDES_PSICO_VIAS = {
  JULIACA: {
    "ADMISION->PABELLON_B": [
      [-15.51425, -70.17995],
      [-15.51455, -70.18075],
      [-15.51438, -70.18118]
    ],
    "ADMISION->FCE_PAB_E": [
      [-15.51438, -70.17990],
      [-15.51480, -70.18070],
      [-15.51505, -70.18165]
    ],
    "ADMISION->SIMULACION": [
      [-15.51405, -70.17895],
      [-15.51395, -70.17790]
    ],
    "ADMISION->GAB_TOPO": [
      [-15.51445, -70.18010],
      [-15.51457, -70.18075]
    ],
    "ADMISION->CENTRAL_2PISO": [
      [-15.51425, -70.17970]
    ],
    "ADMISION->LOZAS_DEPORTIVAS": [
      [-15.51420, -70.17935],
      [-15.51375, -70.17940]
    ],
    "ADMISION->LAB_AMBIENTAL": [
      [-15.51430, -70.17960],
      [-15.51420, -70.18015],
      [-15.51419, -70.18051]
    ],
    "ADMISION->PABELLON_F_103_104": [
      [-15.51430, -70.17960],
      [-15.51440, -70.18010],
      [-15.51442, -70.18025]
    ],
    "ADMISION->PABELLON_F_108": [
      [-15.51430, -70.17960],
      [-15.51410, -70.18010],
      [-15.51399, -70.18033]
    ]
  }
};

// Utilidades compartidas
window.PSICO_UTILS = (() => {
  function getLugar(sedeCode, lugarCode) {
    const sede = window.SEDES_PSICO?.[sedeCode];
    if (!sede) return null;
    return sede.lugares?.[lugarCode] || null;
  }

  function getAllLugares(sedeCode) {
    return window.SEDES_PSICO?.[sedeCode]?.lugares || {};
  }
s
  function getLugarFoto(sedeCode, lugarCode) {
    return getLugar(sedeCode, lugarCode)?.foto || null;
  }

  function getVias(sedeCode, originCode, destCode) {
    const store = window.SEDES_PSICO_VIAS?.[sedeCode] || {};
    return store[`${originCode}->${destCode}`] || [];
  }

  function gmapsDirectionsUrl(sedeCode, originCode, destCode, mode = "walking") {
    const o = getLugar(sedeCode, originCode);
    const d = getLugar(sedeCode, destCode);
    if (!o || !d) return null;

    const origin = encodeURIComponent(`${o.lat},${o.lng}`);
    const dest = encodeURIComponent(`${d.lat},${d.lng}`);

    return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=${mode}`;
  }

  function gmapsPlaceUrl(sedeCode, lugarCode) {
    const l = getLugar(sedeCode, lugarCode);
    if (!l) return null;

    return `https://maps.google.com/?q=${encodeURIComponent(l.lat + "," + l.lng)}`;
  }

  return {
    getLugar,
    getAllLugares,
    getLugarFoto,
    getVias,
    gmapsDirectionsUrl,
    gmapsPlaceUrl
  };
})();