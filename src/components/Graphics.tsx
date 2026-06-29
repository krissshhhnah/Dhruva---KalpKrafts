import Image from "next/image";

export function HeroDunes() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden flex justify-center z-0">
      {/* Cinematic Deep Space Background */}
      <div className="absolute inset-0 z-0 opacity-60">
        <Image
          src="/images/hero-bg.png"
          alt="Deep Space Accretion Disk"
          fill
          className="object-cover animate-cinematic-zoom"
          priority
        />
        {/* Subtle fade at the bottom only */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#000000] via-transparent to-transparent opacity-80" />
      </div>
      
      {/* Central volumetric glow behind the cube */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-600/20 blur-[120px] rounded-[100%] mix-blend-screen" />
    </div>
  );
}

export function FooterGlobe() {
  return (
    <div className="absolute inset-0 pointer-events-none z-0">
      <div className="absolute inset-0 opacity-60">
        <Image
          src="/images/footer-bg.png"
          alt="Cinematic Planet Horizon"
          fill
          className="object-cover animate-cinematic-zoom"
        />
        {/* Subtle fade at the top */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#000000] via-transparent to-[#000000] opacity-80" />
      </div>
    </div>
  );
}
