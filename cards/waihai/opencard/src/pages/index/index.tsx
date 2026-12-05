import { useCallback, useEffect, useRef, useState } from "react";
import { View, Text } from "@tarojs/components";
import { useLoad, useCardTaro, useReady, useDidShow } from "@tarojs/taro";
import { navigateToMiniProgram } from "@open-dy/vibecoding-sdk-opencard/interest-card/runtime/opencard";
import {
  extractOpenCardLoadData,
  fetchCardData,
  resolveCardData,
  type CardData,
  type ChoiceId,
  type OpenCardLoadData,
} from "@/services/card-data";
import "./index.css";

// 结果态「看三条线索」跳转到本工程落地页（省略 appId，由 SDK 填入 APP_ID）。
const miniAppPreloadAppList = [APP_ID].filter((id) => id.length > 0);
/** 选中后停留多久进入下一题（毫秒） */
const ADVANCE_MS = 360;

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: CardData };

export default function IndexPage() {
  const taroRef = useRef<openCardTaro>();
  const mountedRef = useRef(true);
  const bootstrappedRef = useRef(false);
  const loadDataRef = useRef<OpenCardLoadData>();
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const lockedRef = useRef(false);
  const miniAppReadyRef = useRef(false);
  const miniAppShownRef = useRef(false);
  const miniAppPreloadAttemptedRef = useRef(false);

  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [answers, setAnswers] = useState<ChoiceId[]>([]);
  const [picked, setPicked] = useState<ChoiceId | null>(null);
  const [jumpHint, setJumpHint] = useState("");

  useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const tryPreloadMiniApps = () => {
    if (miniAppPreloadAttemptedRef.current || !miniAppReadyRef.current || !miniAppShownRef.current) {
      return;
    }
    const taro = taroRef.current;
    if (!taro) return;
    miniAppPreloadAttemptedRef.current = true;
    if (miniAppPreloadAppList.length === 0) return;
    if (typeof taro?.preloadMiniApp !== "function") return;
    try {
      void Promise.resolve(taro.preloadMiniApp({ appList: miniAppPreloadAppList })).catch(() => undefined);
    } catch {
      // best-effort
    }
  };

  const bootstrapCardData = useCallback(async (useLoadData: boolean) => {
    const taro = taroRef.current;
    if (!taro) return;
    setLoad({ status: "loading" });
    try {
      const data = useLoadData ? await resolveCardData(taro, loadDataRef.current) : await fetchCardData(taro);
      if (!mountedRef.current) return;
      setLoad({ status: "ready", data });
    } catch (error) {
      if (!mountedRef.current) return;
      setLoad({ status: "error", message: error instanceof Error ? error.message : "题目暂时没有加载出来" });
    }
  }, []);

  const tryBootstrapCardData = useCallback(() => {
    if (bootstrappedRef.current || !taroRef.current) return;
    bootstrappedRef.current = true;
    void bootstrapCardData(true);
  }, [bootstrapCardData]);

  useLoad((...args: unknown[]) => {
    const query = args[0] as Record<string, unknown> | undefined;
    const data = args[1] as OpenCardLoadData | undefined;
    loadDataRef.current = extractOpenCardLoadData(query, data);
    tryBootstrapCardData();
  });

  useCardTaro((taro) => {
    taroRef.current = taro;
    tryBootstrapCardData();
    tryPreloadMiniApps();
  });

  useReady(() => {
    miniAppReadyRef.current = true;
    tryPreloadMiniApps();
  });

  useDidShow(() => {
    miniAppShownRef.current = true;
    tryPreloadMiniApps();
  });

  const data = load.status === "ready" ? load.data : null;
  const quiz = data?.views.quiz;
  const result = data?.views.result;
  const total = quiz?.moments.length ?? 0;
  const index = answers.length;
  const finished = Boolean(quiz) && total > 0 && index >= total;
  const moment = quiz && !finished ? quiz.moments[index] : undefined;

  const pick = (id: ChoiceId) => {
    if (!quiz || finished || lockedRef.current) return;
    lockedRef.current = true;
    setPicked(id);
    advanceTimerRef.current = setTimeout(() => {
      if (!mountedRef.current) return;
      setAnswers((prev) => [...prev, id]);
      setPicked(null);
      lockedRef.current = false;
    }, ADVANCE_MS);
  };

  const restart = () => {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    lockedRef.current = false;
    setPicked(null);
    setJumpHint("");
    setAnswers([]);
  };

  const openClues = () => {
    const taro = taroRef.current;
    if (!taro || !result) return;
    setJumpHint("正在打开……");
    const path = `${result.landingPath}?${result.answerParam}=${encodeURIComponent(answers.join(""))}`;
    Promise.resolve(navigateToMiniProgram(taro, { path }))
      .then(() => {
        if (mountedRef.current) setJumpHint("");
      })
      .catch((error: unknown) => {
        console.warn("[waihai] navigateToMiniProgram failed", error);
        if (mountedRef.current) setJumpHint("没能打开，请再点一次");
      });
  };

  // 结果：做点什么（R）排前面、更亮；默念（M）其次；照常（L）是内湖
  const seaStrong = quiz ? quiz.moments.filter((_, i) => answers[i] === "R") : [];
  const seaSoft = quiz ? quiz.moments.filter((_, i) => answers[i] === "M") : [];
  const lake = quiz ? quiz.moments.filter((_, i) => answers[i] === "L") : [];
  const lakeText = result ? `${result.lakeTitle}：${lake.length ? lake.map((m) => m.short).join("、") : result.lakeEmpty}` : "";
  const progressText = `${Math.min(index + 1, total)} / ${total}`;

  const phase = load.status !== "ready" ? load.status : finished ? "result" : "quiz";

  return (
    <View className="widget-root waihai-card">
      {phase === "quiz" ? (
        <View className="widget-header quiz-header">
          {/* 进度画成一条海平线：答一题，那盏灯往前走一格 */}
          <View className="quiz-horizon">
            <View className="quiz-horizon-done" style={{ flexGrow: index, flexShrink: 1, flexBasis: 0 }} />
            <View className="quiz-lantern" />
            <View
              className="quiz-horizon-rest"
              style={{ flexGrow: Math.max(total - 1 - index, 0), flexShrink: 1, flexBasis: 0 }}
            />
          </View>
          <Text className="quiz-progress-text">{progressText}</Text>
        </View>
      ) : null}

      <View
        className={`widget-body ${phase === "loading" || phase === "error" ? "widget-adaptive" : `waihai-${phase}`}`}
        __lynx_timing_flag="__lynx_timing_actual_fmp"
      >
        {phase === "loading" ? <Text className="widget-state-message">正在把 8 个时刻摆出来……</Text> : null}

        {phase === "error" && load.status === "error" ? (
          <View className="state-error">
            <Text className="widget-state-message">{load.message}</Text>
            <View className="state-retry" ariaLabel="重新加载" onClick={() => void bootstrapCardData(false)}>
              <Text className="state-retry-text">重新加载</Text>
            </View>
          </View>
        ) : null}

        {phase === "quiz" && quiz && moment ? (
          <View key={moment.id} className="quiz-stage">
            <View className="quiz-question">
              <Text className="quiz-scene">{moment.scene}</Text>
              <Text className="quiz-prompt">{quiz.prompt}</Text>
            </View>
            <View className="quiz-options">
              {quiz.options.map((opt) => (
                <View
                  key={opt.id}
                  ariaLabel={opt.label}
                  className={`quiz-option quiz-option-${opt.id}${picked === opt.id ? " is-picked" : ""}${picked && picked !== opt.id ? " is-faded" : ""}`}
                  onClick={() => pick(opt.id)}
                >
                  <View className="quiz-option-dot" />
                  <Text className="quiz-option-label">{opt.label}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {phase === "result" && result ? (
          <View className="result-stage">
            <View className="result-head">
              <View className="quiz-lantern result-head-lantern" />
              <Text className="result-title">{result.seaTitle}</Text>
            </View>
            {seaStrong.length + seaSoft.length > 0 ? (
              <View className="result-chips">
                {seaStrong.map((m) => (
                  <View key={m.id} className="result-chip is-strong">
                    <Text className="result-chip-text">{m.short}</Text>
                  </View>
                ))}
                {seaSoft.map((m) => (
                  <View key={m.id} className="result-chip is-soft">
                    <Text className="result-chip-text">{m.short}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text className="result-empty">{result.seaEmpty}</Text>
            )}
            <Text className="result-lake">{lakeText}</Text>
            <Text className="result-summary">{jumpHint || result.summary}</Text>
          </View>
        ) : null}
      </View>

      {phase === "result" && result ? (
        <View className="widget-footer result-actions">
          <View className="result-btn result-btn-ghost" ariaLabel={result.retryText} onClick={restart}>
            <Text className="result-btn-ghost-text">{result.retryText}</Text>
          </View>
          <View className="result-btn result-btn-main" ariaLabel={result.cluesText} onClick={openClues}>
            <Text className="result-btn-main-text">{result.cluesText}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}
