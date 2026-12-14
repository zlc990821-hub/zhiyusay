# 第 06 期：意识 · vibe 版（2026-12-14，无配音）

## 设计
开场的问题是「每天晚上你都会消失一会儿，它去了哪里？它本来在哪里？」。一点光贯穿全片：
1. 脑科学：一场 25 年的赌 → 860 亿神经元、八成在小脑，可没有小脑的人意识照样清楚 → 笛卡尔的松果体其实管犯困 → 裂脑：哪一个才是「他」→ 2023 神经科学家认输，2025 两大理论对决谁也没赢。
2. 哲学：赢了酒的哲学家说难的不是位置，是「红看起来的样子」（困难问题）。
3. 佛经：《楞严经》七处征心，七处都不是 → 音乐空档：会不会它根本不在任何一处？
4. 维度（第 45 小节揭晓）：灯条转起来浮出一幅画 → 画后面是高速激荡的高维球 → 意识不在画里，是看画的那一个 → 大脑是屏 → 詹姆斯的彩色玻璃 → 睡着、麻醉时暗的是玻璃，光一直都在（回应片头「它去了哪里」）。
5. 观察者：观河，「看」没有老 → 向内找这个看的人，就叫修真 → 胶片一格格变，光一直在 → 那个一直在看的，是谁？

参考的 vibe 方法同第 05 期（MiyanoX/vibe-knowledge-video、xinsober/vibe-knowledge-maker，MIT），要点见 `episodes/05_死亡/SCRIPT_vibe.md` 开头。这次在 Claude 的 skill 和插件市场里也搜过，没有现成可用的，沿用本仓库的 Remotion 画布做法。

## 字幕（成片时间）
代码：`studio/src/ep06v/`（`cues.json` 字幕和小节、`cues.ts` 换算时间、`Vibe.tsx` 画面、`geo.ts` 形状、`chars.ts` 由 `tools/ep06v_chars.py` 生成），合成 `Ep06Vibe`；声音 `studio/sound/ep06v_mix.py`。

| 时间 | 字幕 | 英文 |
|---|---|---|
| 0:00.30 | 每天晚上，你都会消失一会儿。 | Every night, you disappear for a while. |
| 0:03.18 | 没有梦的深睡里，没有「你」在经历任何事。 | In deep, dreamless sleep, there is no "you" experiencing anything. |
| 0:06.37 | 早上醒来，它又回来了。 | In the morning, it comes back. |
| 0:09.56 | 它去了哪里？ | Where did it go? |
| 0:11.69 | 或者说：它本来，在哪里？ | Or rather: where was it in the first place? |
| 0:14.88 | 它有个名字。 | It has a name. |
| 0:17.00 | **标题卡**「意识 · 它到底在哪里？」 | |
| | **视角一 · 脑科学** | |
| 0:21.25 | 1998 年，神经科学家和哲学家打了个赌。 | In 1998, a neuroscientist and a philosopher made a bet. |
| 0:24.44 | 赌 25 年内，找到大脑产生意识的机制。 | That within 25 years, we'd find how the brain produces consciousness. |
| 0:27.63 | 赌注：一箱好酒。 | The stake: a case of fine wine. |
| 0:29.76 | 大脑里约有 860 亿个神经元。 | The brain holds about 86 billion neurons. |
| 0:32.94 | 其中约 690 亿个，在后脑的小脑里。 | About 69 billion of them sit in the cerebellum. |
| 0:36.13 | 可有一位女子，天生没有小脑。 | Yet one woman was born without a cerebellum. |
| 0:39.32 | 她走路不稳，可意识清清楚楚。 | She walks unsteadily, but she is fully conscious. |
| 0:42.50 | 笛卡尔说：灵魂的主座，在松果体。 | Descartes: the soul's principal seat is the pineal gland. |
| 0:45.70 | 后来发现，它主要管的是：你什么时候犯困。 | It turned out it mostly decides when you feel sleepy. |
| 0:48.88 | 1960 年代，为治癫痫，有人的左右脑被切开。 | In the 1960s, to treat epilepsy, surgeons split patients' brains in two. |
| 0:52.08 | 只给右脑看「钥匙」，嘴说：什么也没看见。 | Show "key" to the right brain only, and the mouth says: I saw nothing. |
| 0:55.26 | 左手却把钥匙摸了出来。 | Yet the left hand picks out the key. |
| 0:57.39 | 那么，哪一个才是「他」？ | So which one is "him"? |
| 1:00.58 | 2023 年，赌约到期，神经科学家认输。 | In 2023, the bet came due. The neuroscientist conceded. |
| 1:03.76 | 2025 年，两大理论正面对决，谁也没赢。 | In 2025, two leading theories went head to head. Neither won. |
| | **视角二 · 哲学** | |
| 1:08.01 | 赢了酒的哲学家说：难的不是找位置。 | The philosopher who won says the hard part isn't finding the place. |
| 1:11.21 | 你能测出红光的波长：约 700 纳米。 | You can measure red light: about 700 nanometres. |
| 1:14.40 | 却测不出，「红」在你眼里是什么样子。 | But not what red looks like to you. |
| 1:16.52 | 1995 年，他把这叫作「困难问题」。 | In 1995, he called this "the hard problem". |
| | **视角三 · 佛经** | |
| 1:19.70 | 《楞严经》里，阿难也找过它。 | In the Śūraṅgama Sūtra, Ānanda searched for it too. |
| 1:22.89 | 在身内？身外？眼睛里？闭眼的黑暗里？…… | Inside the body? Outside? In the eyes? In the dark behind closed eyes? |
| 1:26.08 | 七个地方，佛陀一一说：不对。 | Seven places. The Buddha rejected every one. |
| 1:29.27 | 会不会，它根本不在任何一处？ | What if it isn't in any place at all? |
| | **视角四 · 维度** | |
| 1:33.52 | 一根灯条，转得够快， | Spin a single strip of light fast enough, |
| 1:36.71 | 空中就浮出一整幅画。 | and a whole picture floats in the air. |
| 1:39.89 | 你看到的世界，就是这样一幅画。 | The world you see is a picture like this. |
| 1:43.09 | 画后面，是一颗更高维的球，在高速激荡。 | Behind it, a higher-dimensional sphere, vibrating at speed. |
| 1:46.28 | 身体、时间、万物，都是它投在低维的光影。 | Body, time, all things: its light cast into lower dimensions. |
| 1:49.46 | 意识不在画里。 | Consciousness is not in the picture. |
| 1:51.59 | 它在画外，是看着这幅画的那一个。 | It is outside: the one watching the picture. |
| 1:54.78 | 大脑不制造它。大脑是那块屏。 | The brain doesn't make it. The brain is the screen. |
| 1:57.96 | 1898 年，詹姆斯说：大脑也许像彩色玻璃。 | In 1898, William James suggested the brain may be like coloured glass. |
| 2:01.16 | 光不是玻璃造的，玻璃只是让它透过来。 | The glass doesn't make the light. It only lets it through. |
| 2:04.34 | 睡着、麻醉时，暗下去的是玻璃， | In sleep or anaesthesia, it's the glass that goes dark, |
| 2:07.54 | 光，一直都在。 | The light never left. |
| | **视角五 · 观察者** | |
| 2:10.72 | 《楞严经》里，佛陀问六十二岁的国王： | In the same sutra, the Buddha asks a king of sixty-two: |
| 2:13.91 | 你三岁就看恒河，今天这个「看」老了吗？ | You've watched the Ganges since you were three. Has the seeing grown old? |
| 2:17.10 | 国王说：没有。 | The king says: it has not. |
| 2:19.22 | **引文卡** 汝面虽皱 / 而此见精 / 性未曾皱 | Your face has wrinkled. This seeing never has. |
| 2:24.53 | 向内去找这个「看的人」，就叫修真。 | Turning inward to find this watcher: that is called cultivating the true. |
| 2:27.73 | 从三岁到此刻，你看见的东西全变了。 | From three until now, everything you've seen has changed. |
| 2:30.92 | 那个一直在看的，是谁？ | Who is the one who has been watching all along? |

之后：参考文献页 6.5 秒（2:35.17 起）→ 品牌片尾 8 秒（2:41.67 起），全片 2:49.67。

## 出处
见 `docs/知识库/主题_意识.md`。片尾参考页列出：Koch 与 Chalmers 的赌约（Scientific American 2023）；Azevedo 2009；Yu 2015；Descartes 1649；Sperry、Gazzaniga 裂脑研究；Cogitate Consortium, Nature 2025；Chalmers 1995；《楞严经》卷一、卷二；W. James 1898；画面为示意。

## 音乐
霓虹兔《Vibe知识大赏》，有版权。交付两版：带歌的预览版（只用来看画面和节拍对不对）、无音乐的发布版（发布时在抖音音乐库搜这首歌加上，从头开始、不要裁剪，节拍才对得上）。

## 发布文案（草稿，待用户改）
> 每天晚上，你都会消失一会儿。那它去了哪里？
> 脑科学、哲学、佛经、维度、观察者——五个视角，找同一个东西。
> 从三岁到现在，你看见的东西全变了。那个一直在看的，是谁？评论区聊聊。
>
> #意识 #知识 #科普 #思考 #楞严经
