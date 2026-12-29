import {useEffect, useState} from 'react';

interface WelcomeScreenProps {
  onDismiss: () => void;
}

export function WelcomeScreen({onDismiss}: WelcomeScreenProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 2200);
    const doneTimer = setTimeout(() => onDismiss(), 2650);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onDismiss]);

  const handleTap = () => {
    setFading(true);
    setTimeout(onDismiss, 260);
  };

  return (
    <div
      role="dialog"
      aria-label="Welcome to Holy Bible KJV"
      onClick={handleTap}
      className={`fixed inset-0 z-[100] flex h-[100dvh] w-full cursor-pointer select-none flex-col items-center justify-between bg-[#202F4C] px-6 py-10 text-[#FAF9F6] transition-opacity duration-400 ease-out pb-safe ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Top spacer to visually center the open Bible & title */}
      <div className="h-6 shrink-0" />

      {/* Center: Open Bible image + only "Holy Bible KJV" directly under it */}
      <div className="flex flex-col items-center justify-center">
        <div
          className="relative flex items-center justify-center"
          style={{
            WebkitMaskImage:
              'radial-gradient(circle at center, black 64%, transparent 98%)',
            maskImage:
              'radial-gradient(circle at center, black 64%, transparent 98%)',
          }}
        >
          <img
            src="/open-bible-splash.png"
            alt="Open Bible"
            className="h-52 w-52 object-contain sm:h-64 sm:w-64 md:h-72 md:w-72"
            referrerPolicy="no-referrer"
          />
        </div>
        <h1 className="mt-2 font-scripture-serif text-3xl font-semibold tracking-wide text-[#F4E6C5] sm:text-4xl">
          Holy Bible KJV
        </h1>
      </div>

      {/* Very bottom credit */}
      <p className="text-center text-xs tracking-wide text-[#FAF9F6]/70 sm:text-sm">
        App developed by Emmanuel tech
      </p>
    </div>
  );
}
