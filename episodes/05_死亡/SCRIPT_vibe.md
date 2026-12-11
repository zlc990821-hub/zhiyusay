# 第 05 期：死亡 · vibe 版（第三版，2026-12-11，无配音）

用户看完配音版后说：还是按「vibe知识大赏」那种没有配音的视频做，结合多方视角，助手想怎么做就怎么做，不要被之前的做法限制住；先去网上找 vibe知识大赏的 skill；音乐用之前那首。

## 参考的 skill（都是 MIT 授权，只学方法，没有搬内容）
- MiyanoX/vibe-knowledge-video：从 8 条原片反推的形式。横屏，2:00–2:45，无配音；BGM 76–78 BPM；五个区域（左上水印、顶部章节、中间动画、70% 高度的注释、底部中英双语字幕）；15–20 秒出标题卡；一句字幕 2.5–4 秒、不超过 20 字；画面始终有东西在动；转场从内容里长出来，不黑场。
- xinsober/vibe-knowledge-maker：题目本身就是主角，第一帧就出现并且在动；第一句是让人意外的具体事实；一个场景只有一个变化；给出尺度和出处；结尾落到观众自己；平台禁区（不画带国界的地图，不用「最」「第一」）。
- HeyChengC/vibe-knowledge-film、Buffaiai/vibe-knowledge-award：这个会话里接不进来，没看。

## 设计：七个视角看同一件事
开场的问题是「死到底是什么」。七个学科各给一个回答，每个回答都把上一个往前推一步：
1. 医学：死亡的那条线是人画的（1968 哈佛，心 → 脑）。
2. 脑科学：脑也不是一下子黑的（2013 大鼠、2023 四位病人里有两位）；藏地的经在临终者耳边念「认出你自己」；两件事有没有关系，不知道。
3. 分子生物学：死后一千多个基因反而升起来，有的到一两天后 → 死不是一瞬间，是一段路。
4. 细胞生物学（第 44 小节旋律重进时揭晓）：死在出生之前就开始了，指缝的细胞按时死去，手指才露出来；apoptosis 是「树叶飘落」；你每天约 3300 亿个细胞死去、换新 → 死一直在帮你活着。
5. 庄子与物理：气聚则生，散则死；身上的碳和铁是恒星造的，人死了它们只是散开。
6. 心理学：道理都懂，人还是怕；1989 年法官实验 → 怕死会在暗处替我们做决定。
7. 维度：托利「死是把不是你的东西全部剥掉」；《平面国》里球穿过平面；刘丰「更高的维度里生和死已被超越」→ 问句收住：「那穿过它的，是谁？」

天元只在最后一个问句里出现，不下结论。三魂按用户要求不出现。

## 字幕（成片时间；开头 3.5 秒是音乐进来前的片头）
代码：`studio/src/ep05v/`（`cues.json` 字幕和小节、`cues.ts` 换算时间、`Vibe.tsx` 画面、`geo.ts` 形状），合成 `Ep05Vibe`；声音 `studio/sound/ep05v_mix.py`。

| 时间 | 字幕 | 英文 |
|---|---|---|
| 0:00.35 | 你读这一行字的工夫， | In the time it takes to read this line, |
| 0:03.57 | 身上已经有上千万个细胞死去。 | over ten million of your cells have died. |
| 0:06.67 | 你没有感觉。你还活着。 | You didn't feel a thing. You're still alive. |
| 0:09.01 | 那么，死到底是什么？ | So what, exactly, is death? |
| 0:12.90 | **标题卡**「死亡 · 七个视角，看同一件事」 | |
| | **视角一 · 医学** | |
| 0:17.58 | 最简单的回答：心跳停了，人就死了。 | The simple answer: the heart stops, and you're dead. |
| 0:22.25 | 后来有了呼吸机：心还在跳，脑却醒不过来。 | Then came the ventilator: the heart beats on, the brain never wakes. |
| 0:26.94 | 1968 年，哈佛医学院的一个委员会， | In 1968, a committee at Harvard Medical School |
| 0:30.83 | 把死亡的那条线，从心挪到了脑。 | moved the line of death from the heart to the brain. |
| 0:34.74 | 原来，死的那条线，是人画的。 | The line, it turns out, is drawn by people. |
| | **视角二 · 脑科学** | |
| 0:38.63 | 可就算看脑，它也不是一下子就黑的。 | But even the brain doesn't go dark all at once. |
| 0:43.29 | 2013 年，科学家记录了大鼠心跳停止后的大脑： | In 2013, scientists recorded rat brains as the heart stopped: |
| 0:47.95 | 30 秒内，脑电突然涌起，比清醒时还要同步。 | within 30 seconds, a surge, more synchronized than when awake. |
| 0:52.65 | 2023 年，四位临终病人里，有两位也出现了这一阵。 | In 2023, two of four dying patients showed it too. |
| 0:57.35 | 那一刻，他们经历了什么？没人知道。 | What did they experience? No one knows. |
| 1:02.00 | 藏地有一部经，专在临终的人耳边念： | A Tibetan text is read aloud to the dying: |
| 1:05.89 | 你的呼吸就要停了。 / 此刻，认出你自己。（引文卡） | Thy breathing is about to cease … At this moment, know thou thyself. |
| 1:11.36 | 这两件事有没有关系？我不知道。 | Are the two connected? I don't know. |
| | **视角三 · 分子生物学** | |
| 1:16.04 | 2017 年，研究者追踪了死后的小鼠和斑马鱼： | In 2017, researchers followed mice and zebrafish after death: |
| 1:20.73 | 一千多个基因的活动，反而升了上去， | more than a thousand genes grew more active, |
| 1:24.61 | 有的，要到死后一两天才升起来。 | some only a day or two after death. |
| 1:29.28 | 所以，死不是一瞬间。它是一段路。 | So death is not an instant. It is a passage. |
| 1:35.51 | 可是，死只发生在路的尽头吗？ | But does death happen only at the end of the road? |
| | **视角四 · 细胞生物学** | |
| 1:44.07 | 在你出生之前，它就开始了。 | It began before you were born. |
| 1:47.99 | 胚胎发育到第七周，手还像一片小桨。 | At about seven weeks, an embryo's hand is a little paddle. |
| 1:51.87 | 指缝里的细胞按时死去，手指才露出来。 | The cells between the fingers die on cue, and fingers appear. |
| 1:56.55 | 1972 年，它被叫作 apoptosis：树叶飘落。 | In 1972 it got a name: apoptosis, 'the falling of leaves'. |
| 2:00.44 | 今天，你每天仍有约 3300 亿个细胞死去、换新。 | Even now, about 330 billion of your cells die and are replaced each day. |
| 2:04.36 | 死，一直在帮你活着。 | Death has been helping you live all along. |
| | **视角五 · 庄子与物理** | |
| 2:06.70 | 可一整个人死了，又去了哪里？ | But when a whole person dies, where do they go? |
| 2:09.82 | 庄子的妻子死了，他难过过，后来敲着盆唱起歌。 | When Zhuangzi's wife died, he grieved, then drummed on a basin and sang. |
| 2:13.71 | 人之生 / 气之聚也 / 聚则为生 / 散则为死（引文卡） | Life is qi gathering. Gathered, it lives; scattered, it dies. |
| 2:17.60 | 物理告诉我们：你身上的碳和铁，是恒星造的。 | Physics tells us: the carbon and iron in you were made in stars. |
| 2:21.49 | 人死了，它们不会消失，只是散开。 | When we die, they don't disappear. They scatter. |
| | **视角六 · 心理学** | |
| 2:25.39 | 道理都懂，可人还是怕。 | We know all this. We're still afraid. |
| 2:28.50 | 1989 年，22 位法官，一半先写下对自己死亡的感受， | In 1989, 22 judges; half first wrote about their own death. |
| 2:33.16 | 再定保释金：写过的平均 455 美元，没写的 50 美元。 | Then they set bail: $455 on average for them, $50 for the rest. |
| 2:37.87 | 怕死，会在暗处替我们做决定。 | Fear of death makes our decisions for us, in the dark. |
| | **视角七 · 维度** | |
| 2:41.75 | 托利说：死，是把不是你的东西，全部剥掉。 | Tolle: "Death is a stripping away of all that is not you." |
| 2:45.66 | 1884 年的小说《平面国》里，一个球穿过平面。 | In the 1884 novel Flatland, a sphere passes through a plane. |
| 2:49.55 | 平面上的人看见：一个圆出生、长大、死去。 | The flatlanders see a circle born, grow, and die. |
| 2:53.45 | 可在球看来，它只是路过。 | To the sphere, it was only passing through. |
| 2:56.56 | 刘丰说：在更高的维度里，生和死已被超越。 | Liu Feng: in higher dimensions, birth and death are transcended. |
| 3:00.46 | 如果生和死，也只是我们看到的切面—— | If life and death are only the slice we can see, |
| 3:03.56 | 那穿过它的，是谁？ | then who is it that passes through? |

之后：参考文献页 7 秒（3:08.56 起）→ 品牌片尾 8 秒（3:15.56 起），全片 3:23.56。

## 出处（片尾参考文献页同）
- Harvard Ad Hoc Committee, A Definition of Irreversible Coma, JAMA 1968（doi:10.1001/jama.1968.03140320031009）
- Borjigin et al., PNAS 2013（大鼠，心跳停止后 30 秒内 γ 波同步涌起）；Xu et al., PNAS 2023（四位病人撤掉呼吸机后，两位出现涌起）
- Pozhitkov et al., Open Biology 2017（小鼠、斑马鱼，死后一千多个基因上调，部分在 24–48 小时）
- Kerr, Wyllie & Currie, British Journal of Cancer 26(4):239–257, 1972（apoptosis，希腊语「花瓣、树叶飘落」，词由阿伯丁大学希腊语教授 James Cormack 建议）
- 人胚胎指缝细胞凋亡：发育约第 7–8 周（Carnegie 19–22 期）
- Sender & Milo, Nature Medicine 27:45–48, 2021（每天约 3300 亿个细胞更替，约每秒 380 万）
- Rosenblatt et al., Journal of Personality and Social Psychology 1989（22 位市法院法官，保释金 455 美元对 50 美元；样本小）
- 《中阴闻教得度》伊文思-温慈英译 1927；《庄子·至乐》《庄子·知北游》
- 托利《当下的力量》1997 第 2 章；E. A. Abbott《平面国》1884；刘丰讲座（良师雅集整理，2019，书未读到原文）
- 画面上注明：动物研究的结果不能直接套到人身上；画面为示意

## 音乐
萨蒂《Gymnopédie No.1》，Kevin MacLeod 录音（incompetech.com），CC BY 4.0，署名在片尾参考文献页，发布文案里也要写。用户如果说的「之前的音乐」是《霓虹兔 - Vibe知识大赏》：那首有版权，不烧进视频，发「无音乐版」，发布时在抖音音乐库里选。

## 发布文案（草稿，待用户改）
> 死，是一瞬间的事吗？
> 医学、脑科学、分子生物学、细胞生物学、庄子与物理、心理学、维度——七个视角，看同一件事。
> 看到最后，你觉得穿过那个平面的，是谁？评论区聊聊。
>
> #死亡 #生命 #知识 #科普 #思考
>
> 音乐："Gymnopedie No 1" Kevin MacLeod (incompetech.com)，Licensed under Creative Commons: By Attribution 4.0 License，http://creativecommons.org/licenses/by/4.0/
