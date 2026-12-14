// 登记场景：剧本里的 id → 场景组件
import {SceneComponent} from '../../engine/Film';
import {Hook} from './Hook';
import {Title} from './Title';
import {Origin, Screen} from './ch1';
import {Steps, Search, Reveal} from './ch2';
import {Descend, Interface, Renew} from './ch3';
import {Boundary, Hijack, Triangle, Wuwo} from './ch4';
import {Turn, Path, Now, Source, Wake, Credits, Outro} from './ch5';

export const SCENES: Record<string, SceneComponent> = {
  Hook, Title, Origin, Screen,
  Steps, Search, Reveal,
  Descend, Interface, Renew,
  Boundary, Hijack, Triangle, Wuwo,
  Turn, Path, Now, Source, Wake, Credits, Outro,
};
