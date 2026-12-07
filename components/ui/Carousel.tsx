// components/Carousel.tsx
import Image from 'next/image';

interface CarouselItem {
  type: 'image' | 'video';
  src: string;
  alt?: string;
  frameWidth?: number;
  imageWidth?: number;
  poster?: string;
  mobile?: {
    frameWidth?: number;
    imageWidth?: number;
  };
}

interface CarouselProps {
  items: CarouselItem[];
  frameHeight?: number;
  mobileFrameHeight?: number;
  isMobile?: boolean;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function Carousel({
  items,
  frameHeight = 600,
  mobileFrameHeight = 420,
  isMobile = false,
}: CarouselProps) {
  const h = isMobile ? mobileFrameHeight : frameHeight;

  return (
    <div className="w-full overflow-x-auto scrollbar-hide">
      <div className="flex gap-4 !pl-10">
        {items.map((item, index) => {
          const rawFrameW = isMobile
            ? item.mobile?.frameWidth ?? item.frameWidth
            : item.frameWidth;

          // No slot width set: the slot takes the image's own shape at the
          // carousel height, so tall or narrow screenshots aren't cropped.
          const fitToImage = rawFrameW === undefined;
          const maxW = isMobile ? 420 : 1200;

          const frameW = fitToImage
            ? undefined
            : isMobile
              ? clamp(rawFrameW, 220, 420)
              : rawFrameW;

          const rawImgW = isMobile
            ? item.mobile?.imageWidth ??
              item.imageWidth ??
              item.mobile?.frameWidth ??
              item.frameWidth
            : item.imageWidth ?? item.frameWidth;

          const imgW =
            frameW === undefined
              ? maxW
              : isMobile
                ? clamp(rawImgW ?? frameW, 200, frameW)
                : rawImgW ?? frameW;

          return (
            <div
              key={index}
              className="shrink-0 bg-[#d9d9d9]/20 flex items-center justify-center overflow-hidden"
              style={{
                height: `${h}px`,
                width: frameW === undefined ? undefined : `${frameW}px`,
              }}
            >
              {item.type === 'image' ? (
                <Image
                  src={item.src}
                  alt={item.alt || ''}
                  width={imgW}
                  height={h}
                  quality={100}
                  priority
                  // A fitted image's width depends on its shape; most are at
                  // most twice as wide as tall, so size downloads for that.
                  sizes={`${fitToImage ? Math.min(h * 2, maxW) : imgW}px`}
                  className="object-contain"
                  // Fit inside the slot whatever the image's shape. Without
                  // this the global img { height: auto } rule lets tall
                  // images overflow the slot and get cropped.
                  style={
                    fitToImage
                      ? { height: `${h}px`, width: 'auto', maxWidth: `${maxW}px` }
                      : { height: `${h}px`, width: `${imgW}px`, maxWidth: '100%' }
                  }
                />
              ) : (
                <video
                  poster={item.poster}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  className="object-cover mobile:object-contain"
                  style={{ width: `${imgW}px`, height: `${h}px` }}
                >
                  <source src={item.src} type="video/mp4" />
                </video>
              )}
            </div>
          );
        })}
        <div className="shrink-0 w-6" style={{ height: `${h}px` }} />
      </div>
    </div>
  );
}