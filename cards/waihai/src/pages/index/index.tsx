/**
 * 兴趣卡落地页：「你的外海在哪里？」
 * 卡面「看三条线索」跳转时带 ?a=LMR…（8 位，L 照常 / M 默念 / R 做点什么），这里直接展示结果；
 * 从宿主按钮进入时没有参数，在本页逐个选完 8 个时刻后展示结果。内容来自 GET /api/waihai/landing。
 */
import { View, Text, Image } from '@tarojs/components'
import { useDidShow, useRouter } from '@tarojs/taro'
import { useCallback, useRef, useState } from 'react'
import { Button } from '@open-dy/vibecoding-sdk-taro/ui/button'
import { CustomNavSpace } from '@/components/custom-nav-space'
import { Network } from '@/network'

type ChoiceId = 'L' | 'M' | 'R'
interface Moment { id: string; scene: string; short: string }
interface ChoiceOption { id: ChoiceId; label: string }
interface Clue { no: string; when: string; title: string; text: string }
interface LandingData {
  moments: Moment[]
  options: ChoiceOption[]
  result: { seaTitle: string; lakeTitle: string; seaEmpty: string; lakeEmpty: string; summary: string }
  landing: {
    heroImage: string
    intro: string
    momentsTitle: string
    choiceShort: Record<ChoiceId, string>
    pendingHint: string
    clues: Clue[]
    conclusion: string
    question: string
    signature: string
  }
  answerParam: string
}
interface LandingResponse { success: boolean; data?: LandingData; message?: string }

const CHOICES: ChoiceId[] = ['L', 'M', 'R']

function parseAnswers(raw: unknown, total: number): (ChoiceId | null)[] {
  const text = typeof raw === 'string' ? decodeURIComponent(raw) : ''
  if (text.length !== total || !/^[LMR]+$/.test(text)) return Array(total).fill(null)
  return text.split('') as ChoiceId[]
}

export default function Index() {
  const router = useRouter()
  const [data, setData] = useState<LandingData | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [answers, setAnswers] = useState<(ChoiceId | null)[]>([])
  const initedRef = useRef(false)

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    return Network.request<LandingResponse>({ url: '/api/waihai/landing', method: 'GET' })
      .then((res) => {
        const body = res?.data as LandingResponse | undefined
        if (!body?.success || !body.data) throw new Error(body?.message || '内容暂时没有加载出来')
        const d = body.data
        setData(d)
        if (!initedRef.current) {
          initedRef.current = true
          setAnswers(parseAnswers(router.params?.[d.answerParam], d.moments.length))
        }
      })
      .catch((e: unknown) => {
        console.warn('[waihai] landing load failed', e)
        setError(e instanceof Error ? e.message : '网络不太稳定，没能加载')
      })
      .finally(() => setLoading(false))
  }, [router.params])

  useDidShow(() => {
    if (!data) void load()
  })

  const choose = (i: number, id: ChoiceId) => {
    setAnswers((prev) => prev.map((v, k) => (k === i ? id : v)))
  }

  if (!data) {
    return (
      <View className="flex min-h-screen flex-col bg-[#021934] px-6 font-sans">
        <CustomNavSpace />
        <View className="flex flex-1 flex-col items-center justify-center">
          <Text className="block text-center text-sm leading-6 text-white/70">
            {loading ? '正在把线索摆出来……' : error}
          </Text>
          {!loading && error ? (
            <Button variant="outline" className="mt-4 rounded-full border border-solid border-white/40 bg-transparent px-6 text-white" onClick={() => void load()}>
              重新加载
            </Button>
          ) : null}
        </View>
      </View>
    )
  }

  const { moments, result, landing } = data
  const done = answers.length === moments.length && answers.every(Boolean)
  const seaStrong = moments.filter((_, i) => answers[i] === 'R')
  const seaSoft = moments.filter((_, i) => answers[i] === 'M')
  const lake = moments.filter((_, i) => answers[i] === 'L')
  const lakeText = lake.length ? lake.map((m) => m.short).join('、') : result.lakeEmpty

  return (
    <View className="flex min-h-screen flex-col bg-[#021934] font-sans">
      <View className="relative overflow-hidden">
        {landing.heroImage ? (
          <Image src={landing.heroImage} mode="widthFix" className="absolute left-0 top-0 block w-full" />
        ) : null}
        <View className="relative px-6 pb-6">
        <CustomNavSpace />
        <Text className="mt-24 block text-2xl font-semibold leading-9 text-white">你的外海在哪里？</Text>
        <Text className="mt-3 block text-sm leading-6 text-white/75">{landing.intro}</Text>

        <View className="mt-6 rounded-2xl border border-solid border-[#f6deb0]/30 bg-white/5 px-5 py-5">
          {done ? (
            <View>
              <Text className="block text-xs leading-5 text-white/60">{result.seaTitle}</Text>
              {seaStrong.length + seaSoft.length > 0 ? (
                <View className="mt-3 flex flex-row flex-wrap gap-2">
                  {seaStrong.map((m) => (
                    <View key={m.id} className="rounded-full bg-[#f6deb0] px-4 py-1">
                      <Text className="text-base font-semibold leading-7 text-[#161823]">{m.short}</Text>
                    </View>
                  ))}
                  {seaSoft.map((m) => (
                    <View key={m.id} className="rounded-full border border-solid border-[#f6deb0]/60 bg-[#f6deb0]/10 px-4 py-1">
                      <Text className="text-base font-semibold leading-7 text-[#f6deb0]">{m.short}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text className="mt-3 block text-base font-semibold leading-7 text-[#a8c4d6]">{result.seaEmpty}</Text>
              )}
              <Text className="mt-4 block text-sm leading-6 text-[#a8c4d6]">{`${result.lakeTitle}：${lakeText}`}</Text>
              <Text className="mt-4 block text-base font-medium leading-7 text-white">{result.summary}</Text>
            </View>
          ) : (
            <Text className="block text-sm leading-6 text-white/70">{landing.pendingHint}</Text>
          )}
        </View>
        </View>
      </View>

      <View className="px-6 pt-2">
        <Text className="block text-base font-semibold leading-7 text-white">{landing.momentsTitle}</Text>
        {moments.map((m, i) => (
          <View key={m.id} className="mt-4 rounded-xl bg-white/5 px-4 py-4">
            <Text className="block text-sm leading-6 text-white/90">{`${i + 1}. ${m.scene}`}</Text>
            <View className="mt-3 flex flex-row gap-2">
              {CHOICES.map((id) => {
                const on = answers[i] === id
                const tone = on
                  ? id === 'L'
                    ? 'border-[#a8c4d6] bg-[#a8c4d6]/20'
                    : id === 'M'
                      ? 'border-[#f6deb0]/70 bg-[#f6deb0]/15'
                      : 'border-[#f6deb0] bg-[#f6deb0]'
                  : 'border-white/20 bg-white/5'
                const textTone = on ? (id === 'R' ? 'text-[#161823]' : 'text-white') : 'text-white/60'
                return (
                  <View
                    key={id}
                    ariaLabel={`${m.short}：${landing.choiceShort[id]}`}
                    className={`flex h-9 flex-1 items-center justify-center rounded-full border border-solid ${tone}`}
                    onClick={() => choose(i, id)}
                  >
                    <Text className={`text-sm font-medium ${textTone}`}>{landing.choiceShort[id]}</Text>
                  </View>
                )
              })}
            </View>
          </View>
        ))}
      </View>

      <View className="px-6 pt-10">
        {landing.clues.map((c) => (
          <View key={c.no} className="mb-4 rounded-2xl border border-solid border-white/10 bg-white/5 px-5 py-5">
            <Text className="block text-xs leading-5 text-[#f6deb0]">{`${c.no} · ${c.when}`}</Text>
            <Text className="mt-2 block text-base font-semibold leading-7 text-white">{c.title}</Text>
            <Text className="mt-2 block text-sm leading-6 text-white/75">{c.text}</Text>
          </View>
        ))}
        <Text className="mt-6 block text-base leading-7 text-white">{landing.conclusion}</Text>
        <Text className="mt-6 block text-lg font-semibold leading-8 text-[#f6deb0]">{landing.question}</Text>
        <Text className="mb-12 mt-12 block text-center text-xs leading-5 text-white/40">{landing.signature}</Text>
      </View>
    </View>
  )
}
