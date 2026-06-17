/**
 * ==========================================================================
 * PROYECTO DE IMPLEMENTACIÓN DE SITIOS WEB DINÁMICOS
 * Actividad: Google Maps / Leaflet + Mashup Multimedia
 * 
 * Este script administra la lógica interactiva, el mapeo geográfico con Leaflet,
 * la síntesis de audio usando Web Audio API, y la manipulación del DOM.
 * ==========================================================================
 */

// 5. BASE DE DATOS LOCAL (Array de objetos con los Puntos de Interés)
const puntosDeInteres = [
    {
        id: "escuela-tecnica",
        nombre: "Escuela Técnica N° 1 \"Otto Krause\"",
        coordenadas: [-34.6160, -58.3798],
        descripcion: "Fundada en 1897 por el Ing. Otto Krause, es una de las instituciones de educación técnica más prestigiosas e históricas de Argentina, pionera en la formación tecnológica nacional.",
        emoji: "🏫",
        categoria: "edu",
        categoriaTxt: "Educación Técnica",
        soundFreq: 329.63, // Nota E4 (Mi)
        soundType: "triangle"
    },
    {
        id: "obelisco",
        nombre: "El Obelisco",
        coordenadas: [-34.6037, -58.3816],
        descripcion: "Emblemático monumento nacional e ícono indiscutido de Buenos Aires. Construido en 1936 en solo 31 días para conmemorar el cuarto centenario de la primera fundación de la ciudad.",
        emoji: "🗽",
        categoria: "mon",
        categoriaTxt: "Monumentos",
        soundFreq: 440.00, // Nota A4 (La) - Estándar de afinación
        soundType: "sine"
    },
    {
        id: "puerto-madero",
        nombre: "Puerto Madero",
        coordenadas: [-34.6114, -58.3614],
        descripcion: "Exclusivo barrio portuario que combina antiguos docks de ladrillo rojo reciclados de la era industrial con modernos rascacielos residenciales, hoteles de lujo y el emblemático Puente de la Mujer.",
        emoji: "🌉",
        categoria: "tur",
        categoriaTxt: "Turismo y Recreación",
        soundFreq: 523.25, // Nota C5 (Do)
        soundType: "sine"
    },
    {
        id: "aeroparque",
        nombre: "Aeroparque Jorge Newbery",
        coordenadas: [-34.5580, -58.4170],
        descripcion: "Ubicado en la Costanera Norte junto al Río de la Plata, es el aeropuerto con mayor tráfico de cabotaje de Argentina, conectando de forma directa la ciudad con las provincias y países limítrofes.",
        emoji: "✈️",
        categoria: "trans",
        categoriaTxt: "Transporte / Aeropuertos",
        soundFreq: 587.33, // Nota D5 (Re)
        soundType: "triangle"
    },
    {
        id: "estadio-monumental",
        nombre: "Estadio Mâs Monumental",
        coordenadas: [-34.5453, -58.4498],
        descripcion: "Propiedad del Club Atlético River Plate, es el estadio con mayor capacidad de Sudamérica (más de 84.000 espectadores). Histórica sede del Mundial de 1978 y de memorables conciertos musicales.",
        emoji: "⚽",
        categoria: "dep",
        categoriaTxt: "Deportes / Estadios",
        soundFreq: 261.63, // Nota C4 (Do central) - Timbre más grave y potente
        soundType: "sawtooth"
    }
];

// Configuración de visualización inicial
const CONFIG = {
    mapCenter: [-34.6037, -58.3816], // Coordenadas de Buenos Aires (Obelisco)
    defaultZoom: 12.5,               // Zoom inicial configurable
    soundDuration: 0.6               // Duración del audio sintetizado en segundos
};

// Variables globales de la aplicación
let map;
const markers = {}; // Almacenará las referencias de los marcadores Leaflet indexados por ID
let audioCtx = null; // Contexto de audio (Lazy loading en la primera interacción)

// ==========================================================================
// 10. REPRODUCCIÓN DE AUDIO (Sintetizador Web Audio API)
// ==========================================================================
/**
 * Genera un sonido sintético agradable utilizando la Web Audio API nativa.
 * Crea un acorde armónico (frecuencia fundamental + quinta justa) con envolvente de volumen.
 * 
 * @param {number} baseFreq - Frecuencia base en Hertz
 * @param {string} type - Tipo de onda del oscilador ('sine', 'triangle', 'sawtooth', 'square')
 */
function playDynamicSound(baseFreq, type = 'sine') {
    try {
        // Inicializar el contexto de audio si no existe (requiere interacción previa del usuario)
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        
        // Reanudar en caso de estar suspendido (bloqueo preventivo del navegador)
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        const now = audioCtx.currentTime;
        const duration = CONFIG.soundDuration;

        // 1. Oscilador 1 (Tono Fundamental)
        const osc1 = audioCtx.createOscillator();
        const gainNode1 = audioCtx.createGain();
        osc1.type = type;
        osc1.frequency.setValueAtTime(baseFreq, now);

        // 2. Oscilador 2 (Armónico - Quinta Justa superior para dar cuerpo musical)
        const osc2 = audioCtx.createOscillator();
        const gainNode2 = audioCtx.createGain();
        // Se utiliza onda 'triangle' para suavizar el timbre del armónico
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(baseFreq * 1.5, now);

        // 3. Configuración de Envolvente del Oscilador Principal (Attack-Decay)
        gainNode1.gain.setValueAtTime(0, now);
        gainNode1.gain.linearRampToValueAtTime(0.1, now + 0.05); // Volumen reducido para mayor sutileza minimalista
        gainNode1.gain.exponentialRampToValueAtTime(0.0001, now + duration); // Caída suave exponencial

        // 4. Configuración de Envolvente del Oscilador Armónico (Ligeramente más tenue)
        gainNode2.gain.setValueAtTime(0, now);
        gainNode2.gain.linearRampToValueAtTime(0.04, now + 0.05); // Armónico sutil
        gainNode2.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        // 5. Conexiones al destino de audio (parlantes)
        osc1.connect(gainNode1);
        gainNode1.connect(audioCtx.destination);

        osc2.connect(gainNode2);
        gainNode2.connect(audioCtx.destination);

        // 6. Iniciar y detener la reproducción en tiempos definidos
        osc1.start(now);
        osc1.stop(now + duration);

        osc2.start(now);
        osc2.stop(now + duration);

    } catch (error) {
        console.warn('La Web Audio API no está disponible o fue prevenida por el navegador:', error);
    }
}

// ==========================================================================
// 10. INICIALIZACIÓN DEL MAPA Y CARGA DE TILES
// ==========================================================================
function initLeafletMap() {
    // 10. Inicialización del mapa en el div id="map"
    map = L.map('map', {
        center: CONFIG.mapCenter,
        zoom: CONFIG.defaultZoom,
        zoomControl: true, // Habilitar controles nativos de zoom
        maxZoom: 18,
        minZoom: 10
    });

    // Cambiar la posición del control de zoom nativo para no tapar los elementos flotantes
    map.zoomControl.setPosition('topright');

    // 10. Carga de tiles OpenStreetMap adaptadas a tema oscuro (CartoDB Dark Matter)
    // Es gratuito, no requiere API key y otorga una estética oscura muy profesional.
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);
}

// ==========================================================================
// 10. CREACIÓN DE MARCADORES Y EVENTOS
// ==========================================================================
/**
 * Recorre la base de datos de ubicaciones utilizando forEach para crear marcadores
 * personalizados y registrar los elementos de la interfaz.
 */
function renderPuntosDeInteres() {
    const listContainer = document.getElementById('locations-list-container');
    const counterBadge = document.getElementById('location-counter');
    
    // Actualizar contador superior
    counterBadge.textContent = `${puntosDeInteres.length} Ubicaciones`;
    
    listContainer.innerHTML = ''; // Limpiar lista visual

    // 6. Recorrido dinámico con forEach
    puntosDeInteres.forEach(punto => {
        
        // A. Crear marcador personalizado utilizando DivIcon (diseño minimalista unificado con borde naranja RAC)
        const customIcon = L.divIcon({
            className: 'custom-marker',
            html: `
                <div class="marker-pin" id="pin-${punto.id}">
                    <span class="marker-emoji">${punto.emoji}</span>
                </div>
            `,
            iconSize: [34, 34],
            iconAnchor: [17, 34],
            popupAnchor: [0, -34]
        });

        // B. Instanciar el marcador en el mapa
        const marker = L.marker(punto.coordenadas, { icon: customIcon }).addTo(map);
        markers[punto.id] = marker; // Guardar referencia en el objeto global

        // C. Diseñar el Popup enriquecido y asociarlo al marcador
        const popupHTML = `
            <div class="popup-content">
                <div class="popup-header">
                    <span class="popup-emoji">${punto.emoji}</span>
                    <h3 class="popup-title">${punto.nombre}</h3>
                </div>
                <p class="popup-desc">${punto.descripcion}</p>
                <div class="popup-footer">
                    <span class="card-badge badge-${punto.categoria}">${punto.categoriaTxt}</span>
                    <span class="popup-sound-hint">🔊 Audio Activo</span>
                </div>
            </div>
        `;

        marker.bindPopup(popupHTML, {
            className: 'custom-popup',
            closeButton: true,
            offset: L.point(0, -5)
        });

        // D. 10. Manejo de eventos click sobre el marcador
        marker.on('click', () => {
            handleLocationSelect(punto, true);
        });

        // E. Crear y agregar la tarjeta (card) interactiva en la barra lateral
        const card = document.createElement('div');
        card.className = `location-card cat-${punto.categoria}`;
        card.id = `card-${punto.id}`;
        card.setAttribute('data-name', punto.nombre.toLowerCase());
        card.setAttribute('data-category', punto.categoriaTxt.toLowerCase());
        
        card.innerHTML = `
            <div class="card-header">
                <div class="card-title-group">
                    <span class="card-emoji">${punto.emoji}</span>
                    <h3 class="card-title">${punto.nombre}</h3>
                </div>
                <span class="card-badge badge-${punto.categoria}">${punto.categoriaTxt}</span>
            </div>
            <p class="card-description">${punto.descripcion}</p>
            <div class="card-footer">
                <span class="card-coords">${punto.coordenadas[0].toFixed(4)}, ${punto.coordenadas[1].toFixed(4)}</span>
                <button class="card-sound-btn" id="sound-btn-${punto.id}" title="Escuchar sonido característico">
                    <span>🔊</span> Sonar
                </button>
            </div>
        `;

        // F. Evento click en la tarjeta de la barra lateral (Interconectividad)
        card.addEventListener('click', (e) => {
            // Si el usuario hace clic específicamente en el botón de sonar interno de la tarjeta,
            // reproducimos el audio directamente sin forzar el paneo del mapa si no lo desea,
            // pero si hace clic en el cuerpo de la tarjeta, volamos hacia el destino y abrimos popup.
            if (e.target.closest('.card-sound-btn')) {
                e.stopPropagation(); // Prevenir propagación de click al contenedor de la tarjeta
                playDynamicSound(punto.soundFreq, punto.soundType);
                animateMarkerBounce(punto.id);
            } else {
                handleLocationSelect(punto, false);
            }
        });

        listContainer.appendChild(card);
    });
}

// ==========================================================================
// GESTIÓN DE SELECCIÓN E INTERACTIVIDAD
// ==========================================================================
/**
 * Administra el estado de selección de un punto de interés.
 * Sincroniza la barra lateral con el mapa, despliega el popup, hace flyTo y reproduce el audio.
 * 
 * @param {object} punto - Datos de la locación seleccionada
 * @param {boolean} clickOriginIsMarker - Indica si el clic provino del marcador físico
 */
function handleLocationSelect(punto, clickOriginIsMarker) {
    const marker = markers[punto.id];
    
    // 1. Desplazamiento suave en el mapa (flyTo) con animación de zoom agradable
    map.flyTo(punto.coordenadas, 15, {
        animate: true,
        duration: 1.2
    });

    // 2. Si el origen es la barra lateral, abrir el popup del marcador de forma manual
    if (!clickOriginIsMarker) {
        marker.openPopup();
    }

    // 3. 10. Reproducción del sonido sintetizado personalizado
    playDynamicSound(punto.soundFreq, punto.soundType);

    // 4. Lanzar micro-animación de rebote (bounce) en el marcador visual del mapa
    animateMarkerBounce(punto.id);

    // 5. Resaltar la tarjeta correspondiente en la barra lateral
    document.querySelectorAll('.location-card').forEach(c => c.classList.remove('active'));
    const targetCard = document.getElementById(`card-${punto.id}`);
    if (targetCard) {
        targetCard.classList.add('active');
        // Hacer scroll automático suave hacia la tarjeta seleccionada en la barra lateral
        targetCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

/**
 * Ejecuta una animación CSS de rebote físico agregando y removiendo una clase
 * al elemento del DOM que representa el marcador en el mapa.
 * 
 * @param {string} puntoId - ID del punto de interés
 */
function animateMarkerBounce(puntoId) {
    const pinEl = document.getElementById(`pin-${puntoId}`);
    if (pinEl) {
        pinEl.classList.remove('marker-bounce');
        // Forzar reflujo del navegador para reiniciar la animación CSS
        void pinEl.offsetWidth; 
        pinEl.classList.add('marker-bounce');
    }
}

// ==========================================================================
// FILTROS, BUSCADOR Y RE-CENTRADOR
// ==========================================================================
function setupUIHandlers() {
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search');
    const recenterBtn = document.getElementById('recenter-map-btn');

    // 1. Buscador en tiempo real
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        let visibleCount = 0;

        // Mostrar / ocultar botón de borrar texto
        clearSearchBtn.style.display = query.length > 0 ? 'block' : 'none';

        // Filtrar tarjetas en el sidebar y marcadores en el mapa en paralelo
        puntosDeInteres.forEach(punto => {
            const card = document.getElementById(`card-${punto.id}`);
            const marker = markers[punto.id];
            
            const matchName = punto.nombre.toLowerCase().includes(query);
            const matchCat = punto.categoriaTxt.toLowerCase().includes(query);
            const matchDesc = punto.descripcion.toLowerCase().includes(query);

            if (matchName || matchCat || matchDesc) {
                // Mostrar tarjeta y marcador
                if (card) card.style.display = 'block';
                if (!map.hasLayer(marker)) marker.addTo(map);
                visibleCount++;
            } else {
                // Ocultar tarjeta y marcador
                if (card) card.style.display = 'none';
                if (map.hasLayer(marker)) map.removeLayer(marker);
            }
        });

        // Mostrar mensaje si no hay resultados
        const listContainer = document.getElementById('locations-list-container');
        let noResultsMsg = document.getElementById('no-results-message');
        
        if (visibleCount === 0) {
            if (!noResultsMsg) {
                noResultsMsg = document.createElement('div');
                noResultsMsg.id = 'no-results-message';
                noResultsMsg.className = 'no-results';
                noResultsMsg.innerHTML = '<p>❌ No se encontraron ubicaciones para la búsqueda.</p>';
                listContainer.appendChild(noResultsMsg);
            }
        } else if (noResultsMsg) {
            noResultsMsg.remove();
        }
    });

    // Botón de limpiar buscador
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        clearSearchBtn.style.display = 'none';
        searchInput.dispatchEvent(new Event('input')); // Disparar filtro de nuevo
        searchInput.focus();
    });

    // 2. Extra: Botón para volver al centro del mapa
    recenterBtn.addEventListener('click', () => {
        // Cerrar popups abiertos
        map.closePopup();
        
        // Deseleccionar tarjetas del sidebar
        document.querySelectorAll('.location-card').forEach(c => c.classList.remove('active'));

        // Volar suavemente al centro inicial y restaurar zoom predeterminado
        map.flyTo(CONFIG.mapCenter, CONFIG.defaultZoom, {
            animate: true,
            duration: 1.5
        });

        // Tono sutil descendente de confirmación al recentrar
        playDynamicSound(440, 'sine');
        setTimeout(() => {
            playDynamicSound(330, 'sine');
        }, 150);
    });
}

// ==========================================================================
// 7. RELOJ EN VIVO Y FECHA ACTUAL EN ESPAÑOL
// ==========================================================================
function startLiveClock() {
    const dateTimeContainer = document.getElementById('current-datetime');
    
    function updateDateTime() {
        const ahora = new Date();
        
        // Configurar opciones de formateo en español
        const opcionesFecha = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        
        const fechaFormateada = ahora.toLocaleDateString('es-ES', opcionesFecha);
        
        // Obtener horas, minutos y segundos formateados con ceros iniciales
        const horas = String(ahora.getHours()).padStart(2, '0');
        const minutos = String(ahora.getMinutes()).padStart(2, '0');
        const segundos = String(ahora.getSeconds()).padStart(2, '0');
        
        // Primera letra del día en mayúscula
        const fechaCapitalizada = fechaFormateada.charAt(0).toUpperCase() + fechaFormateada.slice(1);
        
        dateTimeContainer.innerHTML = `${fechaCapitalizada} &bull; <span style="color: var(--accent); font-weight:700;">${horas}:${minutos}:${segundos}</span>`;
    }
    
    // Ejecutar inmediatamente al cargar e iniciar intervalo por segundo
    updateDateTime();
    setInterval(updateDateTime, 1000);
}

// ==========================================================================
// DISPARADOR DE CARGA DE LA APP
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    // 1. Inicializar el mapa de Leaflet
    initLeafletMap();
    
    // 2. Dibujar marcadores y poblar la barra lateral
    renderPuntosDeInteres();
    
    // 3. Vincular los eventos de los controles de la UI
    setupUIHandlers();
    
    // 4. Iniciar el widget de hora y fecha en tiempo real
    startLiveClock();
    
    console.log("GeoMedia Buenos Aires - App inicializada con éxito.");
});
