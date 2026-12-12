import { motion, useReducedMotion } from 'framer-motion'
import goldEmblem from '../assets/fayloader.png'

export default function PageLoader({
  imageSrc = goldEmblem,
  alt = "Fay's Parfique Luxury Gold Emblem",
  label = 'The Art of Wearing a Scent',
  sublabel = 'Preparing your fragrance experience',
  duration = 5,
  fullScreen = true,
  dark = false,
}) {
  const prefersReducedMotion = useReducedMotion()

  const surfaceBg = dark ? '#0D0C0A' : '#F8F6F1'
  const primaryText = dark ? '#FCFBF8' : '#171512'
  const accentGold = dark ? '#D4B67E' : '#8C6A32'
  const mutedText = dark ? 'rgba(232, 213, 178, 0.58)' : 'rgba(92, 83, 71, 0.72)'
  const hairlineBorder = dark
    ? 'rgba(197, 164, 109, 0.16)'
    : 'rgba(177, 139, 80, 0.22)'

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label || 'Loading'}
      style={{
        backgroundColor: surfaceBg,
        color: primaryText,
      }}
      className={`${
        fullScreen ? 'fixed inset-0 z-[120]' : 'min-h-[380px] w-full'
      } flex flex-col items-center justify-center overflow-hidden px-6 select-none`}
    >
      {/* Subtle Couture Corner Hairline Frame */}
      {fullScreen && (
        <div
          aria-hidden="true"
          style={{ borderColor: hairlineBorder }}
          className="pointer-events-none absolute inset-4 rounded-xs border sm:inset-7"
        />
      )}

      {/* Warm Ambient Gold Halo */}
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                scale: [0.95, 1.08, 0.95],
                opacity: [0.65, 1, 0.65],
              }
        }
        transition={{
          repeat: Infinity,
          duration: 3.6,
          ease: 'easeInOut',
        }}
        className="pointer-events-none absolute h-[340px] w-[340px] rounded-full blur-3xl sm:h-[420px] sm:w-[420px]"
        style={{
          background: dark
            ? 'radial-gradient(circle, rgba(197,164,109,0.20) 0%, rgba(13,12,10,0) 70%)'
            : 'radial-gradient(circle, rgba(197,164,109,0.26) 0%, rgba(248,246,241,0) 70%)',
        }}
      />

      {/* Centered Pulsing Emblem Stage */}
      <div className="relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
        {/* Outer Scent-Mist Pulse Ring 1 */}
        <motion.span
          aria-hidden="true"
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scale: [0.88, 1.32],
                  opacity: [0.55, 0],
                }
          }
          transition={{
            repeat: Infinity,
            duration: 2.6,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{ borderColor: '#C5A46D' }}
          className="pointer-events-none absolute inset-3 rounded-full border"
        />

        {/* Outer Scent-Mist Pulse Ring 2 (Staggered) */}
        <motion.span
          aria-hidden="true"
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scale: [0.88, 1.32],
                  opacity: [0.4, 0],
                }
          }
          transition={{
            repeat: Infinity,
            duration: 2.6,
            delay: 1.25,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{ borderColor: '#B18B50' }}
          className="pointer-events-none absolute inset-3 rounded-full border"
        />

        {/* Slow Orbital Hairline Ring with Gold Accent Dots */}
        <motion.div
          aria-hidden="true"
          animate={prefersReducedMotion ? undefined : { rotate: 360 }}
          transition={{
            repeat: Infinity,
            duration: 18,
            ease: 'linear',
          }}
          style={{ borderColor: hairlineBorder }}
          className="pointer-events-none absolute inset-1.5 rounded-full border"
        >
          <span
            style={{ backgroundColor: '#C5A46D' }}
            className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full shadow-[0_0_8px_rgba(197,164,109,0.85)]"
          />
          <span
            style={{ backgroundColor: '#B18B50' }}
            className="absolute -bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full opacity-75"
          />
        </motion.div>

        {/* Pulsing Emblem Medallion */}
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scale: [1, 1.045, 1],
                }
          }
          transition={{
            repeat: Infinity,
            duration: 2.4,
            ease: 'easeInOut',
          }}
          style={{
            backgroundColor: '#090807',
            borderColor: '#C5A46D',
            boxShadow: dark
              ? '0 22px 50px rgba(0, 0, 0, 0.72), 0 0 0 6px rgba(197, 164, 109, 0.10), inset 0 0 18px rgba(197, 164, 109, 0.18)'
              : '0 20px 44px rgba(23, 21, 18, 0.22), 0 0 0 6px rgba(177, 139, 80, 0.12), inset 0 0 16px rgba(197, 164, 109, 0.16)',
          }}
          className="relative z-10 h-32 w-32 overflow-hidden rounded-full border-2 p-1 sm:h-36 sm:w-36"
        >
          <img
            src={imageSrc}
            alt={alt}
            className="h-full w-full rounded-full object-cover"
          />

          {/* Subtle Diagonal Specular Gold Sheen Sweep */}
          {!prefersReducedMotion && (
            <motion.span
              aria-hidden="true"
              animate={{ x: ['-140%', '220%'] }}
              transition={{
                repeat: Infinity,
                repeatDelay: 1.6,
                duration: 1.4,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(255, 244, 214, 0.22) 50%, transparent 100%)',
              }}
            />
          )}
        </motion.div>
      </div>

      {/* Editorial Divider + Tagline + Synchronized Progress Bar */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 mt-6 flex w-full max-w-[260px] flex-col items-center text-center sm:max-w-[300px]"
      >
        {/* Ornamental Diamond Rule */}
        <div className="mb-3 flex w-28 items-center gap-2">
          <span
            style={{ backgroundColor: hairlineBorder }}
            className="h-px flex-1"
          />
          <span
            style={{ backgroundColor: '#C5A46D' }}
            className="h-1.5 w-1.5 rotate-45"
          />
          <span
            style={{ backgroundColor: hairlineBorder }}
            className="h-px flex-1"
          />
        </div>

        {label && (
          <p
            style={{ color: accentGold }}
            className="text-[10.5px] font-semibold uppercase tracking-[0.28em]"
          >
            {label}
          </p>
        )}

        {sublabel && (
          <p
            style={{ color: mutedText }}
            className="mt-1.5 font-serif text-[13px] italic tracking-wide"
          >
            {sublabel}
          </p>
        )}

        {/* Slender Synchronized Gold Progress Track */}
        <div
          aria-hidden="true"
          style={{
            backgroundColor: dark
              ? 'rgba(197, 164, 109, 0.16)'
              : 'rgba(177, 139, 80, 0.18)',
          }}
          className="mt-4 h-[2px] w-36 overflow-hidden rounded-full"
        >
          <motion.div
            key={`${label}-${duration}`}
            initial={{ scaleX: prefersReducedMotion ? 1 : 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: prefersReducedMotion ? 0 : duration,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              backgroundColor: '#C5A46D',
              transformOrigin: 'left center',
            }}
            className="h-full w-full"
          />
        </div>
      </motion.div>
    </div>
  )
}