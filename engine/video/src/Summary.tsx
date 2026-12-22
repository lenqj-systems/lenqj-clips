import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {BLACK, FONT, GRAY, LINE, Logo, progress, TEXT, useArchivo} from './brand';

export type SummaryProps = {
  map: string;
  result: string;
  score: [number, number];
  player: string;
  kills: number;
  deaths: number;
  assists: number;
  headshots: number;
  adr: number;
  heading: string;
  /** The round, and what happened in it: ['R12', '3K']. */
  highlights: [string, string][];
};

const Enter: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties}> = ({
  at,
  children,
  style,
}) => {
  const p = progress(useCurrentFrame(), at, at + 36);
  return <div style={{opacity: p, translate: `0 ${12 * (1 - p)}px`, ...style}}>{children}</div>;
};

const Rule: React.FC<{at: number}> = ({at}) => (
  <div
    style={{
      height: 1,
      backgroundColor: LINE,
      width: `${100 * progress(useCurrentFrame(), at, at + 36)}%`,
      margin: '40px 0',
    }}
  />
);

const label: React.CSSProperties = {
  fontWeight: 600,
  fontSize: 28,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  color: GRAY,
};

export const Summary: React.FC<SummaryProps> = (props) => {
  useArchivo();
  const frame = useCurrentFrame();
  const stats: [string, string][] = [
    ['Kills', `${props.kills}`],
    ['Deaths', `${props.deaths}`],
    ['Assists', `${props.assists}`],
    ['Headshot', `${props.headshots}%`],
    ['ADR', `${props.adr}`],
  ];

  return (
    <AbsoluteFill style={{backgroundColor: BLACK, color: TEXT, fontFamily: FONT}}>
      <AbsoluteFill style={{padding: '110px 160px', opacity: 1 - progress(frame, 276, 299)}}>
        <Enter at={12} style={{...label, display: 'flex', justifyContent: 'space-between'}}>
          <span>{props.map}</span>
          <span style={{color: TEXT}}>{props.result}</span>
        </Enter>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 20}}>
          <Enter at={24} style={{fontWeight: 900, fontStretch: '78%', fontSize: 230, lineHeight: 1}}>
            {props.score[0]} : {props.score[1]}
          </Enter>
          <Enter
            at={36}
            style={{
              fontWeight: 800,
              fontStretch: '112%',
              letterSpacing: '-0.02em',
              fontSize: props.player.length > 16 ? 56 : 88,
              maxWidth: 900,
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              textOverflow: 'ellipsis',
              paddingBottom: 20,
            }}
          >
            {props.player}
          </Enter>
        </div>
        <Rule at={48} />
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)'}}>
          {stats.map(([name, value], i) => (
            <Enter key={name} at={60 + i * 9}>
              <div style={{fontWeight: 900, fontStretch: '78%', fontSize: 120}}>{value}</div>
              <div style={label}>{name}</div>
            </Enter>
          ))}
        </div>
        <Rule at={108} />
        <Enter at={126} style={label}>
          {props.heading}
        </Enter>
        <Enter
          at={138}
          style={{
            fontWeight: 600,
            fontSize: props.highlights.length > 6 ? 34 : 46,
            lineHeight: 1.4,
            marginTop: 12,
            maxWidth: 1300,
            display: 'flex',
            flexWrap: 'wrap',
            columnGap: '1.5em',
          }}
        >
          {props.highlights.map(([round, what], i) => (
            <span key={i} style={{whiteSpace: 'nowrap'}}>
              <span style={{color: GRAY, marginRight: '0.4em'}}>{round}</span>
              {what}
            </span>
          ))}
        </Enter>
        <Enter at={150} style={{position: 'absolute', right: 160, bottom: 90}}>
          <Logo width={200} />
        </Enter>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
