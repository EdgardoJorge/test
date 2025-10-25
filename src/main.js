import './style.css'

// CONFIGURACION
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const PUSHER_KEY = 'ffe42ba29cf735fcd0ac'
const PUSHER_CLUSTER = 'mt1'

// Variables globales
let pusher
let channel
let miId
let receptorId

// Habilitar logs de Pusher
Pusher.logToConsole = true

// Elementos del DOM
const loginSection = document.getElementById('loginSection')
const chatSection = document.getElementById('chatSection')
const miIdInput = document.getElementById('miId')
const receptorIdInput = document.getElementById('receptorId')
const btnIniciarChat = document.getElementById('btnIniciarChat')
const btnSalir = document.getElementById('btnSalir')
const btnEnviar = document.getElementById('btnEnviar')
const messageInput = document.getElementById('messageInput')
const messagesContainer = document.getElementById('messagesContainer')
const displayMiId = document.getElementById('displayMiId')
const displayReceptorId = document.getElementById('displayReceptorId')

// Event Listeners
btnIniciarChat.addEventListener('click', iniciarChat)
btnSalir.addEventListener('click', cerrarSesion)
btnEnviar.addEventListener('click', enviarMensaje)
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') enviarMensaje()
})

// FUNCIONES PRINCIPALES

function iniciarChat() {
    miId = parseInt(miIdInput.value)
    receptorId = parseInt(receptorIdInput.value)
    
    if (!miId || !receptorId) {
        alert('Por favor ingresa ambos IDs')
        return
    }
    
    if (miId === receptorId) {
        alert('No puedes chatear contigo mismo')
        return
    }
    
    loginSection.classList.add('hidden')
    chatSection.classList.remove('hidden')
    displayMiId.textContent = miId
    displayReceptorId.textContent = receptorId
    
    pusher = new Pusher(PUSHER_KEY, {
        cluster: PUSHER_CLUSTER,
        encrypted: true
    })
    
    const canalNombre = `chat-${miId}`
    channel = pusher.subscribe(canalNombre)
    
    channel.bind('nuevo-mensaje', function(data) {
        console.log('Mensaje recibido via Pusher:', data)
        mostrarMensaje(data)
    })
    
    console.log(`Conectado al canal: ${canalNombre}`)
    
    cargarHistorial()
}

function cerrarSesion() {
    if (pusher) pusher.disconnect()
    
    loginSection.classList.remove('hidden')
    chatSection.classList.add('hidden')
    messagesContainer.innerHTML = `
        <div class="empty-state">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p>No hay mensajes aun<br>Envia el primero</p>
        </div>
    `
    miIdInput.value = ''
    receptorIdInput.value = ''
    messageInput.value = ''
}

async function cargarHistorial() {
    try {
        const response = await fetch(
            `${API_URL}/historial-mensajes?id_usuario1=${miId}&id_usuario2=${receptorId}`
        )
        const data = await response.json()
        
        if (data.success && data.mensajes.length > 0) {
            const emptyState = document.querySelector('.empty-state')
            if (emptyState) emptyState.remove()
            
            data.mensajes.forEach(mensaje => {
                mostrarMensaje(mensaje)
            })
            
            console.log(`Historial cargado: ${data.mensajes.length} mensajes`)
        }
    } catch (error) {
        console.error('Error al cargar historial:', error)
    }
}

async function enviarMensaje() {
    const texto = messageInput.value.trim()
    
    if (!texto) return
    
    try {
        const response = await fetch(`${API_URL}/enviar-mensaje`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                id_emisor: miId,
                id_receptor: receptorId,
                texto_mensaje: texto
            })
        })
        
        const data = await response.json()
        
        if (data.success) {
            messageInput.value = ''
            console.log('Mensaje enviado:', data.data)
        } else {
            alert('Error: ' + data.error)
        }
    } catch (error) {
        console.error('Error:', error)
        alert('Error al enviar mensaje')
    }
}

function mostrarMensaje(mensaje) {
    const emptyState = document.querySelector('.empty-state')
    if (emptyState) emptyState.remove()
    
    const existe = messagesContainer.querySelector(`[data-id="${mensaje.id_mensaje}"]`)
    if (existe) return
    
    const messageDiv = document.createElement('div')
    messageDiv.setAttribute('data-id', mensaje.id_mensaje)
    
    const esMio = mensaje.id_emisor === miId
    messageDiv.className = `message ${esMio ? 'sent' : 'received'}`
    
    const fecha = new Date(mensaje.fecha_envio)
    const hora = fecha.toLocaleTimeString('es-ES', { 
        hour: '2-digit', 
        minute: '2-digit' 
    })
    
    messageDiv.innerHTML = `
        <div class="message-bubble">
            <div class="message-content">${escapeHtml(mensaje.texto_mensaje)}</div>
            <div class="message-time">${hora}</div>
        </div>
    `
    
    messagesContainer.appendChild(messageDiv)
    messagesContainer.scrollTop = messagesContainer.scrollHeight
}

function escapeHtml(text) {
    const div = document.createElement('div')
    div.textContent = text
    return div.innerHTML
}
