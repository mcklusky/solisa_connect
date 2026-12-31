import Image from 'next/image';

// The white-lettered logo is for the deep blue ground, the navy one for light surfaces.
export default function Logo({ onDark = false, className = 'w-32', ...props }) { return <Image className={`h-auto ${className}`} src={onDark ? '/brand/solis-logo-dark.png' : '/brand/solis-logo.png'} width={268} height={202} alt="Solis Hospital" {...props} />; }
