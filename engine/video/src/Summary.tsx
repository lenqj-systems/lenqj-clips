import React from 'react';
import {Enter, type Highlight, Highlights, label, LastPage, type Result, Rule} from './LastPage';

export type SummaryProps = Result & {
  player: string;
  kills: number;
  deaths: number;
  assists: number;
  headshots: number;
  adr: number;
  heading: string;
  highlights: Highlight[];
};

/** After a player's own plays: how the match went for them. */
export const Summary: React.FC<SummaryProps> = (props) => {
  const stats: [string, string][] = [
    ['Kills', `${props.kills}`],
    ['Deaths', `${props.deaths}`],
    ['Assists', `${props.assists}`],
    ['Headshot', `${props.headshots}%`],
    ['ADR', `${props.adr}`],
  ];

  return (
    <LastPage {...props} of={props.player}>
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
      <Enter at={138}>
        <Highlights
          list={props.highlights}
          style={{
            fontSize: props.highlights.length > 6 ? 34 : 46,
            lineHeight: 1.4,
            marginTop: 12,
            maxWidth: 1300,
          }}
        />
      </Enter>
    </LastPage>
  );
};
