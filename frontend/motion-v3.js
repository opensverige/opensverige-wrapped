import {workshopFrame} from './workshop-stats';
import {storyFrame} from './workshop-story';
import {fps} from './design';

export function motionFrame(stats,scenes,frame) {
  return (stats.format==='stats'?workshopFrame:storyFrame)(stats,scenes,frame,fps);
}
