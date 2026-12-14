import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Compass } from 'lucide-react';
import Swal from 'sweetalert2';

interface InteractiveMapProps {
  initialLat: number;
  initialLng: number;
  onChange: (lat: number, lng: number) => void;
  onAddressFetch?: (address: string) => void;
  height?: string;
}

export default function InteractiveMap({
  initialLat,
  initialLng,
  onChange,
  onAddressFetch,
  height = "240px"
}: InteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [isLocating, setIsLocating] = useState(false);

  // Load Leaflet dynamically or read from window
  useEffect(() => {
    let isMounted = true;
    let resizeObserver: ResizeObserver | null = null;

    const initLeaflet = () => {
      if (!isMounted || !containerRef.current) return;
      
      const L = (window as any).L;
      if (!L) return;

      try {
        // Clean up previous instance if any
        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
        }

        // Initialize Map
        const map = L.map(containerRef.current, {
          zoomControl: true,
          fadeAnimation: true,
          markerZoomAnimation: true
        }).setView([initialLat, initialLng], 14);
        mapRef.current = map;

        // Add Tile Layer (CartoDB Voyager looks premium and clean)
        L.tileLayer('https://{s}.tile.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
          maxZoom: 20
        }).addTo(map);

        // Custom divIcon to bypass Leaflet asset loading bugs and look beautiful
        const customIcon = L.divIcon({
          html: `
            <div class="relative flex items-center justify-center">
              <div class="w-7 h-7 bg-neutral-950 border-2 border-[#D4AF37] shadow-lg flex items-center justify-center text-[#D4AF37] transition-transform hover:scale-110">
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-map-pin">
                  <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.2 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0z"/>
                  <circle cx="12" cy="10" r="3"/>
                </svg>
              </div>
            </div>
          `,
          className: 'custom-leaflet-pin',
          iconSize: [28, 28],
          iconAnchor: [14, 28]
        });

        // Create Draggable Marker
        const marker = L.marker([initialLat, initialLng], { 
          draggable: true,
          icon: customIcon
        }).addTo(map);
        markerRef.current = marker;

        // Handle Drag Events
        marker.on('dragend', async () => {
          const position = marker.getLatLng();
          onChange(position.lat, position.lng);
          if (onAddressFetch) {
            await reverseGeocode(position.lat, position.lng);
          }
        });

        // Handle Map Click to relocate marker
        map.on('click', async (e: any) => {
          const { lat, lng } = e.latlng;
          marker.setLatLng([lat, lng]);
          onChange(lat, lng);
          if (onAddressFetch) {
            await reverseGeocode(lat, lng);
          }
        });

        // Force a resize calculation shortly after mount
        setTimeout(() => {
          if (isMounted && mapRef.current) {
            mapRef.current.invalidateSize();
          }
        }, 150);

        setTimeout(() => {
          if (isMounted && mapRef.current) {
            mapRef.current.invalidateSize();
          }
        }, 600);

        // Setup ResizeObserver to recalculate tiles dynamically when containers animate/open
        if (containerRef.current && typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            if (isMounted && mapRef.current) {
              mapRef.current.invalidateSize();
            }
          });
          resizeObserver.observe(containerRef.current);
        }

        setLoading(false);
      } catch (e) {
        console.error('Error initializing Leaflet Map:', e);
      }
    };

    // Initialize Leaflet
    const L = (window as any).L;
    if (L) {
      initLeaflet();
    } else {
      // In case scripts loaded via index.html are still compiling/fetching
      const interval = setInterval(() => {
        if ((window as any).L) {
          clearInterval(interval);
          initLeaflet();
        }
      }, 100);
      return () => {
        clearInterval(interval);
        isMounted = false;
        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
        }
      };
    }

    return () => {
      isMounted = false;
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch (err) {
          // ignore already removed
        }
        mapRef.current = null;
      }
    };
  }, []);

  // Sync state if initialLat/initialLng changes from parent
  useEffect(() => {
    if (mapRef.current && markerRef.current && !loading) {
      const currentPos = markerRef.current.getLatLng();
      if (Math.abs(currentPos.lat - initialLat) > 0.0001 || Math.abs(currentPos.lng - initialLng) > 0.0001) {
        markerRef.current.setLatLng([initialLat, initialLng]);
        mapRef.current.setView([initialLat, initialLng], mapRef.current.getZoom() || 14);
      }
    }
  }, [initialLat, initialLng, loading]);

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
        headers: {
          'Accept-Language': 'id,en',
          'User-Agent': 'Wangik-Parfumerie-App/1.0'
        }
      });
      if (response.ok) {
        const data = await response.json();
        if (data && onAddressFetch) {
          const addr = data.address || {};
          const parts: string[] = [];

          // 1. Building / Place
          const building = (addr.amenity || addr.building || addr.shop || addr.office || addr.tourism || addr.historic || addr.leisure || addr.industrial || addr.aeroway || addr.railway || '').trim();
          
          // 2. Road / Street
          const road = (addr.road || addr.highway || addr.pedestrian || addr.path || addr.street || '').trim();
          
          // 3. House Number
          const houseNumber = (addr.house_number || '').trim();

          // 4. Neighborhood / Complex / RT / RW
          const neighbourhood = (addr.neighbourhood || addr.allotments || '').trim();

          // 5. Kelurahan / Desa / Suburb (In Indonesia, suburb, village, quarter, hamlet are Kelurahan or Desa)
          const village = (addr.village || addr.suburb || addr.quarter || addr.hamlet || '').trim();

          // 6. Subdistrict (Kecamatan)
          const subdistrict = (addr.city_district || addr.subdistrict || addr.subcounty || addr.township || '').trim();

          // 7. City / Regency (Kota/Kabupaten)
          const city = (addr.city || addr.county || addr.town || addr.municipality || '').trim();

          // 8. Province (Provinsi)
          const state = (addr.state || '').trim();

          // 9. Postal Code
          const postcode = (addr.postcode || '').trim();

          // Format Street and Building
          let streetPart = '';
          if (road) {
            if (!road.toLowerCase().startsWith('jl.')) {
              streetPart = `Jl. ${road}`;
            } else {
              streetPart = road;
            }
            if (houseNumber) {
              streetPart += ` No. ${houseNumber}`;
            }
            if (building) {
              streetPart += ` (${building})`;
            }
          } else if (building) {
            streetPart = building;
            if (houseNumber) {
              streetPart += ` No. ${houseNumber}`;
            }
          }

          if (streetPart) {
            parts.push(streetPart);
          }

          if (neighbourhood) {
            parts.push(neighbourhood);
          }

          if (village) {
            const vLower = village.toLowerCase();
            const isDuplicate = streetPart.toLowerCase().includes(vLower);
            if (!isDuplicate) {
              if (!vLower.startsWith('kel.') && !vLower.startsWith('kelurahan') && !vLower.startsWith('desa') && !vLower.startsWith('desa.')) {
                parts.push(`Kel./Desa ${village}`);
              } else {
                parts.push(village);
              }
            }
          }

          if (subdistrict) {
            const sdLower = subdistrict.toLowerCase();
            const isDuplicate = parts.some(p => p.toLowerCase().includes(sdLower));
            if (!isDuplicate) {
              if (!sdLower.startsWith('kec') && !sdLower.startsWith('kecamatan')) {
                parts.push(`Kec. ${subdistrict}`);
              } else {
                parts.push(subdistrict);
              }
            }
          }

          if (city) {
            const cityLower = city.toLowerCase();
            const isDuplicate = parts.some(p => p.toLowerCase().includes(cityLower));
            if (!isDuplicate) {
              if (cityLower.includes('kabupaten') || cityLower.startsWith('kab.')) {
                parts.push(city);
              } else if (cityLower.includes('kota') || cityLower.startsWith('kota')) {
                parts.push(city);
              } else {
                if (addr.county && addr.county.toLowerCase() === cityLower) {
                  parts.push(`Kab. ${city}`);
                } else {
                  parts.push(`Kota ${city}`);
                }
              }
            }
          }

          if (state) {
            const sLower = state.toLowerCase();
            const isDuplicate = parts.some(p => p.toLowerCase().includes(sLower));
            if (!isDuplicate) {
              if (!sLower.startsWith('provinsi') && !sLower.startsWith('prov.')) {
                parts.push(`Provinsi ${state}`);
              } else {
                parts.push(state);
              }
            }
          }

          if (postcode) {
            parts.push(postcode);
          }

          const formattedAddress = parts.length > 0 ? parts.join(', ') : data.display_name;
          onAddressFetch(formattedAddress);
        }
      }
    } catch (err) {
      console.warn('Geocoding error:', err);
    }
  };

  const handleGetCurrentLocation = async () => {
    if (!navigator.geolocation) {
      Swal.fire({
        icon: 'error',
        title: 'Tidak Didukung',
        text: 'Browser Anda tidak mendukung Geolocation / GPS.',
        confirmButtonColor: '#171717'
      });
      return;
    }

    setIsLocating(true);

    const requestGPS = () => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          onChange(latitude, longitude);
          
          if (mapRef.current && markerRef.current) {
            markerRef.current.setLatLng([latitude, longitude]);
            mapRef.current.setView([latitude, longitude], 16);
          }

          Swal.fire({
            icon: 'success',
            title: 'GPS Terkunci',
            text: `Lokasi berhasil didapatkan secara realtime.`,
            timer: 1500,
            showConfirmButton: false
          });

          await reverseGeocode(latitude, longitude);
          setIsLocating(false);
        },
        (error) => {
          setIsLocating(false);
          console.error(error);
          Swal.fire({
            icon: 'error',
            title: 'GPS Gagal',
            text: 'Gagal mendapatkan lokasi GPS. Pastikan izin lokasi aktif.',
            confirmButtonColor: '#171717'
          });
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    };

    // Confirm first if geolocation is in prompt state
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const status = await navigator.permissions.query({ name: 'geolocation' as any });
        if (status.state === 'denied') {
          Swal.fire({
            icon: 'warning',
            title: 'Izin GPS Ditolak',
            text: 'Izin akses lokasi Anda diblokir di browser. Silakan aktifkan izin lokasi di pengaturan browser Anda.',
            confirmButtonColor: '#171717'
          });
          setIsLocating(false);
          return;
        } else if (status.state === 'prompt') {
          const result = await Swal.fire({
            title: 'Gunakan GPS Anda?',
            text: 'Kami memerlukan izin lokasi Anda untuk mencocokkan titik pengiriman COD secara instan.',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Izinkan',
            cancelButtonText: 'Nanti Saja',
            confirmButtonColor: '#171717',
            cancelButtonColor: '#737373'
          });
          if (result.isConfirmed) {
            requestGPS();
          } else {
            setIsLocating(false);
          }
          return;
        }
      }
    } catch (err) {
      console.warn('Permissions API query fallback, opening prompt directly.', err);
    }

    requestGPS();
  };

  return (
    <div className="space-y-2 font-sans">
      <div className="relative border border-neutral-200 bg-neutral-50 overflow-hidden rounded-sm" style={{ height }}>
        {loading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/85 gap-2">
            <Compass className="w-8 h-8 text-luxury-gold animate-spin" />
            <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Memuat Peta Interaktif...</span>
          </div>
        )}
        <div ref={containerRef} className="w-full h-full z-0" />
        
        {/* Floating Location Controls */}
        <div className="absolute top-2 right-2 z-10">
          <button
            type="button"
            onClick={handleGetCurrentLocation}
            disabled={isLocating || loading}
            className="p-2 bg-white border border-neutral-200 hover:border-luxury-gold shadow-md text-neutral-700 hover:text-luxury-charcoal transition-all font-bold text-xs flex items-center gap-1.5 cursor-pointer rounded-xs"
            title="Gunakan GPS Saya"
          >
            <MapPin className={`w-3.5 h-3.5 text-luxury-gold ${isLocating ? 'animate-bounce' : ''}`} />
            <span className="text-[10px] uppercase tracking-wider">{isLocating ? 'Mencari...' : 'Gunakan GPS Saya'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
