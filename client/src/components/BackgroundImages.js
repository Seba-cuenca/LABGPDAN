import React, { useState, useEffect } from 'react';

const BackgroundImages = () => {
  const [currentImage, setCurrentImage] = useState(0);

  // Imágenes oficiales de GPDAN - reemplazan el fondo bordo
  const backgroundImages = [
    '/4-cerdos-juntos.jpg',                    // Imagen principal de cerdos
    '/Our-race-no-eartags-low.webp',          // Imagen de la raza GPDAN
    '/Purebred-cross-breeding-photo-01.webp', // Cruzamiento puro
    '/Purebred-cross-breeding-photo-01 (1).webp', // Variante 1
    '/Purebred-cross-breeding-photo-01 (2).webp', // Variante 2
    '/duroc.webp',                             // Raza Duroc
    '/yorkshire.webp',                         // Raza Yorkshire
    '/landrace.webp',                          // Raza Landrace
    '/hybrid.webp'                             // Híbridos
  ];

  console.log('🖼️ BackgroundImages renderizando, imagen actual:', currentImage);
  console.log('🖼️ Imágenes disponibles:', backgroundImages);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % backgroundImages.length);
    }, 6000); // Cambiar cada 6 segundos para mostrar más imágenes GPDAN

    return () => clearInterval(interval);
  }, [backgroundImages.length]);

  return (
    <div className="background-slideshow">
      {backgroundImages.map((image, index) => (
        <div
          key={index}
          className={`background-slide ${index === currentImage ? 'active' : ''}`}
          style={{
            backgroundImage: `url(${image})`
          }}
        />
      ))}

      {/* Overlay sutil para legibilidad del texto */}
      <div className="background-overlay">
        <div className="gpdan-pattern"></div>
      </div>
    </div>
  );
};

export default BackgroundImages;