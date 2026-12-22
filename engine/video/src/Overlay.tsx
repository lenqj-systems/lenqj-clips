import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ACCENT, ADDRESS, FONT, Logo, TEXT, useArchivo} from './brand';

/** Full-frame transparent watermark laid over the gameplay: top centre, no plate. */
export const Overlay: React.FC = () => {
  useArchivo();
  return (
    <AbsoluteFill style={{alignItems: 'center'}}>
      <div
        style={{
          marginTop: 26,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          filter: 'drop-shadow(0 1px 4px rgba(0, 0, 0, 0.75))',
        }}
      >
        <Logo width={112} />
        <div style={{display: 'flex', gap: 5}}>
          {[1, 0.65, 0.3].map((opacity) => (
            <div
              key={opacity}
              style={{width: 7, height: 26, background: ACCENT, opacity, transform: 'skewX(-22deg)'}}
            />
          ))}
        </div>
        <div
          style={{
            fontFamily: FONT,
            fontWeight: 700,
            fontSize: 18,
            textTransform: 'uppercase',
            letterSpacing: '0.22em',
            color: TEXT,
          }}
        >
          {ADDRESS}
        </div>
      </div>
    </AbsoluteFill>
  );
};
