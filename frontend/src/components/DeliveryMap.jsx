import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export default function DeliveryMap({ restaurantLat, restaurantLng, customerLat, customerLng }) {
  const mapRef = useRef(null)
  const instanceRef = useRef(null)

  useEffect(() => {
    if (!mapRef.current || !customerLat || !customerLng) return

    if (instanceRef.current) {
      instanceRef.current.remove()
      instanceRef.current = null
    }

    const cLat = Number(customerLat)
    const cLng = Number(customerLng)
    const rLat = Number(restaurantLat)
    const rLng = Number(restaurantLng)

    const map = L.map(mapRef.current).setView([cLat, cLng], 14)
    instanceRef.current = map

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    L.circleMarker([rLat, rLng], {
      radius: 8,
      color: '#1a1815',
      fillColor: '#c9a86a',
      fillOpacity: 1,
    })
      .addTo(map)
      .bindPopup('Sharada Cafe')

    L.circleMarker([cLat, cLng], {
      radius: 8,
      color: '#1a1815',
      fillColor: '#10b981',
      fillOpacity: 1,
    })
      .addTo(map)
      .bindPopup('Delivery Location')
      .openPopup()

    if (Number.isFinite(rLat) && Number.isFinite(rLng)) {
      L.polyline(
        [
          [rLat, rLng],
          [cLat, cLng],
        ],
        { color: '#c9a86a', weight: 3, dashArray: '6 6' }
      ).addTo(map)
      map.fitBounds(
        [
          [rLat, rLng],
          [cLat, cLng],
        ],
        { padding: [30, 30] }
      )
    }

    return () => {
      if (instanceRef.current) {
        instanceRef.current.remove()
        instanceRef.current = null
      }
    }
  }, [restaurantLat, restaurantLng, customerLat, customerLng])

  return <div ref={mapRef} className="w-full h-48 rounded-2xl border border-ink/10 z-10" />
}
