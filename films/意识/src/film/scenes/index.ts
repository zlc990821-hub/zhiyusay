// 登记场景：剧本里的 id → 场景组件
import {SceneComponent} from '../../engine/Film';
import {Hook} from './Hook';
import {Title} from './Title';

export const SCENES: Record<string, SceneComponent> = {Hook, Title};
