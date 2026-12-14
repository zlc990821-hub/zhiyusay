// 这部片子的全局设置：片名、外观、配乐、署名。
import {FilmConfig} from '../engine/Film';

export const FILM: FilmConfig = {
  title: '意识',
  look: 'ink',
  // 霓虹兔《Vibe知识大赏》有版权：只用于给用户看节拍的预览版；发布版不带音乐，用户在抖音音乐库里加
  music: {file: '../../studio/media_src/ep06/霓虹兔 - Vibe知识大赏.mp3', offset: 0, gain: 1.0, plays: [0, 159.37]},
  credit: '',
  light: {x: 0.5, y: 0.4},
};
