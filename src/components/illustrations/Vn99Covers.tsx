import type {ReactElement} from 'react';
import type {Vn99Spec} from '../../data/vn99Games';
import {renderBackdrop, type BackdropTheme} from './bgSystem';
import {renderVn99ScenePart1} from './Vn99CoversPart1';
import {renderVn99ScenePart2} from './Vn99CoversPart2';

const GROUP_THEMES: Record<Vn99Spec['group'], BackdropTheme[]> = {
  'xa-stress': ['warmPaper', 'pastelPop', 'zenSand', 'skyHorizon', 'waterDepth'],
  'phan-xa': ['arcadeCourt', 'skyHorizon', 'darkNeon', 'blueprint', 'pastelPop'],
  'vat-ly': ['woodTable', 'kitchenTile', 'radialStudio', 'warmPaper', 'arcadeCourt'],
  'cong-so': ['notebook', 'checkerDesk', 'blueprint', 'woodTable', 'radialStudio'],
};

function getVn99BackdropTheme(spec: Vn99Spec): BackdropTheme {
  if (spec.num === 5) return 'darkNeon';
  if (spec.num === 30 || spec.num === 36 || spec.num === 49) return 'nightStars';
  if (spec.num === 2 || spec.num === 13 || spec.num === 14 || spec.num === 24 || spec.num === 83) return 'waterDepth';
  const pool = GROUP_THEMES[spec.group];
  return pool[spec.num % pool.length];
}

export function renderVn99Cover(spec: Vn99Spec): ReactElement {
  const theme = getVn99BackdropTheme(spec);
  return (
    <g>
      {renderBackdrop(spec.id, theme, 4000 + spec.num * 17)}
      {spec.num <= 50 ? renderVn99ScenePart1(spec.num) : renderVn99ScenePart2(spec.num)}
    </g>
  );
}
