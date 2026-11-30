import {workshopFrame} from './workshop-stats';
import {storyFrame} from './workshop-story';
import {fps} from './design';

export function motionFrame(stats,scenes,frame) {
  const portrait=stats.format==='stats';
  return (portrait?workshopFrame:storyFrame)(stats,scenes,frame,fps);
}
