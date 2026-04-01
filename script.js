// --- CONFIGURACIÓN DE AUDIO BÁSICA ---
const audio = new Audio();
let playlist = [];
let currentIndex = 0;

// --- CONFIGURACIÓN DE WEB AUDIO API (Para el Visualizador) ---
let audioContext;
let audioSource;
let analyser;
const canvas = document.getElementById('visualizerCanvas');
const canvasCtx = canvas.getContext('2d');

// Elementos UI
const playBtn = document.getElementById('playBtn');
const fileUpload = document.getElementById('fileUpload');
const playlistItems = document.getElementById('playlistItems');
const progressFill = document.getElementById('progressFill');

// --- 1. INICIALIZAR EL CONTEXTO DE AUDIO ---
// (Esto debe hacerse tras una interacción del usuario, como un click)
function initAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        // Creamos la fuente desde el elemento de audio
        audioSource = audioContext.createMediaElementSource(audio);
        
        // Creamos el analizador
        analyser = audioContext.createAnalyser();
        
        // Conectamos: Fuente -> Analizador -> Salida (Altavoces)
        audioSource.connect(analyser);
        analyser.connect(audioContext.destination);
        
        // Configuración del analizador
        analyser.fftSize = 256; // Número de muestras de frecuencia
        
        // Ajustar el tamaño del canvas a su tamaño real de visualización
        resizeCanvas();
    }
}

// Función para ajustar el tamaño interno del canvas
function resizeCanvas() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
}
window.addEventListener('resize', resizeCanvas); // Por si cambia el tamaño de la ventana

// --- 2. DIBUJAR EL VISUALIZADOR (Loop de Animación) ---
function drawVisualizer() {
    if (!analyser) return; // Esperar a que esté inicializado

    requestAnimationFrame(drawVisualizer);

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyser.getByteFrequencyData(dataArray); // Llenar array con datos de frecuencia

    // Limpiar canvas con fondo negro ligeramente transparente para efecto trail
    canvasCtx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

    const barWidth = (canvas.width / bufferLength) * 2.5;
    let barHeight;
    let x = 0;

    // Colores de Palermo Codeina
    const neonGreen = '#39ff14';
    const neonPurple = '#8a2be2';

    for (let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i];

        // Crear un degradado para cada barra (Verde -> Púrpura)
        const gradient = canvasCtx.createLinearGradient(0, canvas.height, 0, canvas.height - barHeight);
        gradient.addColorStop(0, neonGreen);
        gradient.addColorStop(1, neonPurple);

        canvasCtx.fillStyle = gradient;
        
        // Añadir brillo (glow)
        canvasCtx.shadowBlur = 15;
        canvasCtx.shadowColor = neonGreen;

        // Dibujar la barra (X, Y, Ancho, Alto)
        // La Y se calcula para que las barras suban desde abajo
        canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

        x += barWidth + 1; // Espacio entre barras
    }
}

// --- 3. GESTIÓN DE LA PLAYLIST Y CONTROLES ---

fileUpload.addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
        const url = URL.createObjectURL(file);
        playlist.push({ name: file.name, url: url });
        renderPlaylist();
    });
    // Si es el primer tema cargado, lo preparamos
    if (playlist.length === 1) {
        loadTrack(0, false); // false = no autoplay al cargar
    }
});

function renderPlaylist() {
    playlistItems.innerHTML = '';
    playlist.forEach((track, index) => {
        const div = document.createElement('div');
        div.className = `playlist-item ${index === currentIndex ? 'active' : ''}`;
        div.innerText = `> ${track.name.substring(0, 30)}...`;
        div.onclick = () => loadTrack(index, true);
        playlistItems.appendChild(div);
    });
}

function loadTrack(index, shouldPlay) {
    currentIndex = index;
    audio.src = playlist[index].url;
    document.getElementById('trackTitle').innerText = playlist[index].name;
    
    // Resaltar el tema actual en la playlist
    renderPlaylist(); 

    if (shouldPlay) {
        playAudio();
    } else {
        playBtn.innerText = "PLAY";
    }
}

function playAudio() {
    // Inicializar el Web Audio al primer play
    initAudioContext(); 
    
    audio.play();
    playBtn.innerText = "PAUSE";
    
    // Arrancar el loop de dibujo
    drawVisualizer(); 
}

playBtn.onclick = () => {
    if (!audio.src) return; // Nada cargado

    if (audio.paused) {
        playAudio();
    } else {
        audio.pause();
        playBtn.innerText = "PLAY";
    }
};

document.getElementById('nextBtn').onclick = () => {
    if (playlist.length === 0) return;
    currentIndex = (currentIndex + 1) % playlist.length;
    loadTrack(currentIndex, true);
};

document.getElementById('prevBtn').onclick = () => {
    if (playlist.length === 0) return;
    currentIndex = (currentIndex - 1 + playlist.length) % playlist.length;
    loadTrack(currentIndex, true);
};

// --- 4. BARRA DE PROGRESO Y TIEMPOS ---
audio.ontimeupdate = () => {
    if (isNaN(audio.duration)) return;
    const pct = (audio.currentTime / audio.duration) * 100;
    progressFill.style.width = `${pct}%`;
    
    document.getElementById('currentTime').innerText = formatTime(audio.currentTime);
    document.getElementById('duration').innerText = formatTime(audio.duration);
};

// Hacer clic en la barra de progreso para saltar
document.getElementById('progressContainer').onclick = (e) => {
    const container = document.getElementById('progressContainer');
    const rect = container.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    audio.currentTime = pos * audio.duration;
};

function formatTime(seconds) {
    if (isNaN(seconds)) return "00:00";
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min < 10 ? '0' : ''}${min}:${sec < 10 ? '0' : ''}${sec}`;
}