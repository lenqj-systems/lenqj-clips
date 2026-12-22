import React from 'react';
import {Composition, registerRoot, Still} from 'remotion';
import {Outro} from './Outro';
import {Overlay} from './Overlay';
import {Intro, LogoAnimation} from './scenes';
import {Summary, SummaryProps} from './Summary';

const size = {width: 1920, height: 1080, fps: 60};

const sample: SummaryProps = {
  map: 'de_dust2',
  result: 'Victorie',
  score: [13, 10],
  player: 'player1',
  kills: 16,
  deaths: 18,
  assists: 6,
  headshots: 68,
  adr: 82,
  heading: 'Highlight-uri',
  highlights: [['R12', '3K']],
};

const Root: React.FC = () => (
  <>
    <Composition id="Intro" component={Intro} durationInFrames={150} {...size} />
    <Composition id="Summary" component={Summary} durationInFrames={300} defaultProps={sample} {...size} />
    <Composition id="Outro" component={Outro} durationInFrames={390} {...size} />
    <Composition id="Logo" component={LogoAnimation} durationInFrames={240} defaultProps={{background: true}} {...size} />
    <Composition id="LogoTransparent" component={LogoAnimation} durationInFrames={240} defaultProps={{background: false}} {...size} />
    <Still id="Overlay" component={Overlay} width={1920} height={1080} />
  </>
);

registerRoot(Root);
