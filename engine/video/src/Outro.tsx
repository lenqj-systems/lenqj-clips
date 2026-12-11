import React from 'react';
import {CameraMotionBlur} from '@remotion/motion-blur';
import {AbsoluteFill, Easing, getStaticFiles, Img, interpolate, random, spring, staticFile, useCurrentFrame} from 'remotion';
import {ACCENT_LIGHT, BLACK, FONT, GRAY, ACCENT, TEXT, useArchivo} from './brand';
import {LOGO_PATHS, LOGO_TRANSFORM, LOGO_VIEWBOX} from './logoPaths';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const inOut = Easing.inOut(Easing.cubic);
const out = Easing.out(Easing.cubic);

// All motion uses transforms: left/top snap to whole pixels and make slow moves stutter.
const at = (x: number, y: number, rest = '') => `translate3d(${x}px, ${y}px, 0) ${rest}`;

/** The outline draws itself, the fill wipes in diagonally, then one reflection passes over. */
export const DrawnLogo: React.FC<{frame: number; width: number}> = ({frame, width}) => {
  const {width: w, height: h} = LOGO_VIEWBOX;
  const wipe = interpolate(frame, [52, 118], [-80, w + 140], {...clamp, easing: inOut});
  const outline = 1 - interpolate(frame, [84, 128], [0, 1], {...clamp, easing: inOut});
  const shine = interpolate(frame, [132, 196], [-260, w + 120], {...clamp, easing: inOut});
  return (
    <svg
      width={width}
      height={(width * h) / w}
      viewBox={`0 0 ${w} ${h}`}
      style={{fillRule: 'evenodd', overflow: 'visible'}}
    >
      <defs>
        <clipPath id="logo-wipe">
          <polygon points={`-100,-20 ${wipe + 70},-20 ${wipe - 70},${h + 20} -100,${h + 20}`} />
        </clipPath>
        <clipPath id="logo-shape">
          {LOGO_PATHS.map((path, index) => (
            <path key={index} d={path.d} transform={LOGO_TRANSFORM} />
          ))}
        </clipPath>
        <linearGradient id="logo-shine" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={ACCENT_LIGHT} stopOpacity="0" />
          <stop offset="0.5" stopColor={ACCENT_LIGHT} stopOpacity="0.95" />
          <stop offset="1" stopColor={ACCENT_LIGHT} stopOpacity="0" />
        </linearGradient>
      </defs>
      <g clipPath="url(#logo-wipe)">
        <g transform={LOGO_TRANSFORM}>
          {LOGO_PATHS.map((path, index) => (
            <path key={index} d={path.d} fill={path.green ? ACCENT : TEXT} />
          ))}
        </g>
      </g>
      <g transform={LOGO_TRANSFORM}>
        {LOGO_PATHS.map((path, index) => {
          // Letters first, left to right, then the green J with its underline.
          const start = 4 + (path.green ? 4 : index - 1) * 6;
          const draw = interpolate(frame, [start, start + 60], [0, 1], {...clamp, easing: inOut});
          return (
            <path
              key={index}
              d={path.d}
              pathLength={1}
              fill="none"
              stroke={ACCENT}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeDasharray={1}
              strokeDashoffset={1 - draw}
              strokeOpacity={Math.min(1, draw * 6) * outline}
            />
          );
        })}
      </g>
      <g clipPath="url(#logo-shape)">
        <rect x={shine} y={-40} width={150} height={h + 80} fill="url(#logo-shine)" transform={`skewX(-22) translate(${h * 0.2}, 0)`} />
      </g>
    </svg>
  );
};

// The game's own HUD icons, extracted from the local CS2 install (public/cs2).
// x, y are offsets from the centre; depth > 1 is closer to the camera.
const ICONS: {name: string; w: number; h: number; x: number; y: number; depth: number; green: boolean}[] = [
  {name: 'headshot', w: 120, h: 120, x: -610, y: -210, depth: 1.15, green: false},
  {name: 'ak47', w: 290, h: 110, x: -190, y: -340, depth: 0.9, green: true},
  {name: 'hegrenade', w: 80, h: 110, x: 310, y: -320, depth: 1.0, green: false},
  {name: 'awp', w: 340, h: 100, x: 600, y: -120, depth: 1.2, green: true},
  {name: 'knife_karambit', w: 140, h: 110, x: 520, y: 290, depth: 0.9, green: false},
  {name: 'c4', w: 120, h: 120, x: -40, y: 350, depth: 1.0, green: true},
  {name: 'deagle', w: 150, h: 110, x: -540, y: 260, depth: 1.05, green: false},
];

// The icons are Valve's and are copied in by tools/extract_cs2_icons.py; skip any that are missing.
const AVAILABLE = new Set(getStaticFiles().map((file) => file.name));

/** A white game icon, tinted by using it as a mask over a flat colour. */
const GameIcon: React.FC<{name: string; w: number; h: number; color: string}> = ({name, w, h, color}) => {
  const src = staticFile(`cs2/${name}.svg`);
  const mask = `url(${src}) center / contain no-repeat`;
  return (
    <div style={{width: w, height: h, backgroundColor: color, mask, WebkitMask: mask}}>
      {/* Makes the render wait until the file is loaded. */}
      <Img src={src} style={{width: 1, height: 1, opacity: 0}} />
    </div>
  );
};

const CONTACTS = [
  {
    value: 'lenqj.ro',
    icon: (
      <>
        <circle cx="12" cy="12" r="9.5" />
        <ellipse cx="12" cy="12" rx="4" ry="9.5" />
        <path d="M2.5 12h19M4 7.2h16M4 16.8h16" />
      </>
    ),
  },
  {
    value: '@lenqj.builds',
    icon: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4.3" />
        <circle cx="17.3" cy="6.7" r="0.9" fill={ACCENT} stroke="none" />
      </>
    ),
  },
];

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  // One slow, uninterrupted camera move ties every element together.
  const camera = interpolate(frame, [0, 390], [1.18, 1], {...clamp, easing: out});
  const leave = interpolate(frame, [224, 290], [0, 1], {...clamp, easing: inOut});
  const move = interpolate(frame, [236, 300], [0, 1], {...clamp, easing: inOut});
  const rule = interpolate(frame, [264, 304], [0, 1], {...clamp, easing: inOut});
  const dust = interpolate(frame, [50, 130, 230, 296], [0, 1, 1, 0], clamp);

  return (
    <AbsoluteFill>
      {new Array(44).fill(0).map((_, i) => {
        const depth = 0.5 + random(`depth${i}`) * 1.2;
        const size = 3 + depth * 5;
        const x = (random(`x${i}`) - 0.5) * 1900 * camera * depth;
        const y = ((random(`y${i}`) - 0.5) * 1100 - frame * 0.35 * depth) * camera;
        const twinkle = 0.55 + 0.45 * Math.sin(frame / 22 + i * 1.7);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 960 - size / 2,
              top: 540 - size / 2,
              width: size,
              height: size,
              borderRadius: '50%',
              backgroundColor: i % 4 === 0 ? TEXT : ACCENT,
              transform: at(x, y),
              filter: `blur(${Math.abs(depth - 1) * 5}px)`,
              opacity: dust * twinkle * 0.7,
            }}
          />
        );
      })}

      {ICONS.filter((icon) => AVAILABLE.has(`cs2/${icon.name}.svg`)).map((icon, i) => {
        const enter = spring({
          frame: frame - 80 - i * 6,
          fps: 60,
          config: {damping: 200},
          durationInFrames: 90,
        });
        // Start near the logo, glide out, then keep drifting until they fade.
        const reach = (0.3 + 0.7 * enter) * (1 + 0.12 * leave * icon.depth) * camera * icon.depth;
        const bob = Math.sin(frame / 34 + i * 1.3) * 9;
        const turn = (1 - enter) * (i % 2 ? 16 : -16) + Math.sin(frame / 60 + i) * 4;
        const color = icon.green ? ACCENT : TEXT;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 960 - icon.w / 2,
              top: 540 - icon.h / 2,
              transform: at(
                icon.x * reach,
                icon.y * reach + bob,
                `scale(${(0.5 + 0.5 * enter) * icon.depth}) rotate(${turn}deg)`,
              ),
              filter: `blur(${12 * (1 - enter) + 10 * leave + Math.abs(icon.depth - 1) * 5}px)`,
              opacity: enter * (1 - leave) * (icon.depth > 1.1 ? 0.7 : 0.95),
            }}
          >
            <GameIcon name={icon.name} w={icon.w} h={icon.h} color={color} />
          </div>
        );
      })}

      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          transform: at(-270 * move, 0, `scale(${camera})`),
        }}
      >
        <DrawnLogo frame={frame} width={620} />
      </AbsoluteFill>

      {/* end card: the logo slides left, the contacts appear on the right */}
      <div
        style={{
          position: 'absolute',
          left: 1070,
          top: 540 - 115,
          width: 3,
          height: 230,
          backgroundColor: ACCENT,
          transform: `scaleY(${rule})`,
          opacity: Math.min(1, rule * 4),
        }}
      />
      <div style={{position: 'absolute', left: 1120, top: 540 - 92, fontFamily: FONT}}>
        {CONTACTS.map(({icon, value}, i) => {
          const show = interpolate(frame, [278 + i * 12, 322 + i * 12], [0, 1], {...clamp, easing: out});
          return (
            <div
              key={value}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 22,
                height: 76,
                marginBottom: 32,
                opacity: show,
                transform: at(-28 * (1 - show), 0),
              }}
            >
              <svg width={58} height={58} viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth={1.7} strokeLinecap="round">
                {icon}
              </svg>
              <div style={{fontWeight: 800, fontSize: 56, color: TEXT}}>{value}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const Outro: React.FC = () => {
  useArchivo();
  const frame = useCurrentFrame();
  const end = interpolate(frame, [372, 389], [0, 1], clamp);

  return (
    <AbsoluteFill style={{backgroundColor: BLACK}}>
      <AbsoluteFill style={{opacity: 1 - end}}>
        {/* Real motion blur: each frame blends several moments in time. */}
        <CameraMotionBlur shutterAngle={200} samples={8}>
          <Scene />
        </CameraMotionBlur>
        <AbsoluteFill
          style={{background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55))'}}
        />
      </AbsoluteFill>
      {/* Fine grain hides banding in the dark gradients. */}
      <svg width="1920" height="1080" style={{position: 'absolute', opacity: 0.07, mixBlendMode: 'screen'}}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="1920" height="1080" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};
