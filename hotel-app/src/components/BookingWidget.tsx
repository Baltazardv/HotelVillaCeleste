import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// Motor de reservas externo del hotel (proveedor "R2", com-r2.com).
// Equivale al embed que entregó el proveedor: un <iframe> más un listener de
// postMessage que (1) ajusta la altura del iframe según lo que reporta el
// widget y (2) abre un modal a pantalla completa cuando el widget lo solicita
// (p. ej. para continuar la reserva / pago). El <script> original se reescribe
// como efecto de React (los <script> en JSX no se ejecutan).
const SRC =
  'https://hotelvillaceleste.com-r2.com/embed/hospedaje?color=00A76F&reservar=sitio'

export default function BookingWidget() {
  const ref = useRef<HTMLIFrameElement>(null)
  const [overlayUrl, setOverlayUrl] = useState<string | null>(null)

  useEffect(() => {
    const origin = new URL(SRC).origin

    function onMessage(e: MessageEvent) {
      if (e.origin !== origin || !e.data || e.data.r2Widget !== 'hospedaje') return
      if (e.data.height && ref.current) {
        ref.current.style.height = e.data.height + 'px'
      }
      if (
        typeof e.data.abrir === 'string' &&
        e.data.abrir.indexOf(origin + '/') === 0
      ) {
        setOverlayUrl(e.data.abrir)
      }
    }

    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  // Bloquea el scroll del documento y oculta los CTAs flotantes (WhatsApp /
  // teléfono) mientras el modal está abierto, para que no tapen la reserva/pago.
  useEffect(() => {
    if (!overlayUrl) return
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    document.body.classList.add('booking-modal-open')
    return () => {
      html.style.overflow = prev
      document.body.classList.remove('booking-modal-open')
    }
  }, [overlayUrl])

  return (
    <>
      <iframe
        ref={ref}
        id="r2-booking-hospedaje"
        title="Motor de reservas — Hotel Villa Celeste"
        src={SRC}
        width="100%"
        height={120}
        style={{ border: 'none', width: '100%' }}
        scrolling="no"
        loading="lazy"
      />
      {overlayUrl && createPortal(
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            zIndex: 2147483647,
            background: '#fff',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <button
            type="button"
            aria-label="Cerrar"
            onClick={() => setOverlayUrl(null)}
            style={{
              alignSelf: 'flex-end',
              margin: '8px 12px',
              padding: '6px 16px',
              border: '1px solid #ddd',
              borderRadius: 20,
              background: '#fff',
              color: '#222',
              font: '600 14px/1.2 sans-serif',
              cursor: 'pointer',
            }}
          >
            {'\u2715 Cerrar'}
          </button>
          <iframe
            src={overlayUrl}
            title="Reservar"
            allow="payment *"
            style={{ flex: 1, width: '100%', border: 'none' }}
          />
        </div>,
        document.body,
      )}
    </>
  )
}
