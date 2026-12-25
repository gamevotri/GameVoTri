import {useEffect, useState, type FC} from 'react';
import {MINI_100_MAP} from '../data/mini100';
import {MINI_200_MAP} from '../data/mini200';
import {MINI_300_MAP} from '../data/mini300';
import {renderMini100Cover} from './illustrations/Mini100Covers';
import {renderMini200Cover} from './illustrations/Mini200Covers';
import {renderMini300Cover} from './illustrations/Mini300Covers';
import {renderGithubGameCover} from './illustrations/GithubGameCover';
import {renderPlaypagerCover} from './illustrations/PlaypagerCovers';
import {renderCustomExternalCover} from './illustrations/CustomExternalCovers';
import {renderClassroomCover} from './illustrations/ClassroomCovers';
import {renderMultiplayer3DCover} from './illustrations/Multiplayer3DCovers';
import {renderParty4PCover} from './illustrations/Party4PCovers';
import {renderVn99Cover} from './illustrations/Vn99Covers';
import {VN99_MAP} from '../data/vn99Games';
import {HeroArcadeIllustration, renderStandaloneCover} from './illustrations/StandaloneCovers';

export {HeroArcadeIllustration};

export const GameCoverIllustration: FC<{gameId: string; className?: string}> = ({
  gameId,
  className = '',
}) => {
  const vn99 = VN99_MAP.get(gameId);
  if (vn99) {
    return (
      <svg viewBox="0 0 360 250" fill="none" className={className} aria-hidden="true">
        {renderVn99Cover(vn99)}
      </svg>
    );
  }

  const mini100 = MINI_100_MAP.get(gameId);
  if (mini100) {
    return (
      <svg viewBox="0 0 360 250" fill="none" className={className} aria-hidden="true">
        {renderMini100Cover(mini100.num)}
      </svg>
    );
  }

  const mini200 = MINI_200_MAP.get(gameId);
  if (mini200) {
    return (
      <svg viewBox="0 0 360 250" fill="none" className={className} aria-hidden="true">
        {renderMini200Cover(mini200.num)}
      </svg>
    );
  }

  const mini300 = MINI_300_MAP.get(gameId);
  if (mini300) {
    return (
      <svg viewBox="0 0 360 250" fill="none" className={className} aria-hidden="true">
        {renderMini300Cover(mini300.num)}
      </svg>
    );
  }

  const mp3dCover = renderMultiplayer3DCover(gameId);
  if (mp3dCover) {
    return (
      <svg viewBox="0 0 360 250" fill="none" className={className} aria-hidden="true">
        {mp3dCover}
      </svg>
    );
  }

  const party4PCover = renderParty4PCover(gameId);
  if (party4PCover) {
    return (
      <svg viewBox="0 0 360 250" fill="none" className={className} aria-hidden="true">
        {party4PCover}
      </svg>
    );
  }

  const ppCover = renderPlaypagerCover(gameId);
  if (ppCover) {
    return (
      <svg viewBox="0 0 360 250" fill="none" className={className} aria-hidden="true">
        {ppCover}
      </svg>
    );
  }

  const customCover = renderCustomExternalCover(gameId);
  if (customCover) {
    return (
      <svg viewBox="0 0 360 250" fill="none" className={className} aria-hidden="true">
        {customCover}
      </svg>
    );
  }

  const classroomCover = renderClassroomCover(gameId);
  if (classroomCover) {
    return (
      <svg viewBox="0 0 360 250" fill="none" className={className} aria-hidden="true">
        {classroomCover}
      </svg>
    );
  }

  const ghCover = renderGithubGameCover(gameId);
  if (ghCover) {
    return (
      <svg viewBox="0 0 360 250" fill="none" className={className} aria-hidden="true">
        {ghCover}
      </svg>
    );
  }

  const standalone = renderStandaloneCover(gameId);
  return (
    <svg viewBox="0 0 360 250" fill="none" className={className} aria-hidden="true">
      {standalone}
    </svg>
  );
};

export const GameCoverMedia: FC<{
  gameId: string;
  coverImage?: string;
  title?: string;
  className?: string;
}> = ({gameId, coverImage, title, className = ''}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [gameId, coverImage]);

  if (coverImage && !imgFailed) {
    return (
      <img
        src={coverImage}
        alt={title ? `Ảnh bìa ${title}` : ''}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={className}
      />
    );
  }

  return <GameCoverIllustration gameId={gameId} className={className} />;
};
