
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, ArrowUpRight, BarChart3, BookOpen, Check, ChevronDown, CircleHelp, Clock3,
  Copy, Crosshair, Flag, Gauge, Layers3, MapPin, MessageCircle, Navigation, Plus,
  Radar, RefreshCw, Search, Settings2, Sparkles, Target, Trash2, Users, X, Zap
} from 'lucide-react'
import './index.css'

type Product = { id: string; name: string; tagline: string; pain: string; audience: string; hook: string; color: string }
type ApiConfig = { amapKey: string; securityJsCode: string; baseURL: string; apiKey: string; model: string }
type Poi = { label: string; count: number; color: string }
type RawPoi = { name: string; type: string; address?: string; distance?: number; lng?: number; lat?: number }
type MicroSpot = { name: string; distance?: number; reason: string; action: string; lng?: number; lat?: number }
type Spot = {
  id: string; name: string; district: string; city: string; type: string; x: number; y: number
  lng: number; lat: number; poIs: Poi[]; rawPois?: RawPoi[]; people: string; score: number
  tier: string; peak: string; micro: MicroSpot[]; opening: string; risk: string
}
type Footprint = {
  id: string; spotId: string; spotName: string; city: string; district: string; time: string
  reach: number; leads: number; feedback: string; note: string; x: number; y: number; lng?: number; lat?: number
}
type CopyTarget = 'script' | 'review' | null
type CardSource = 'amap-ai' | 'amap-local' | 'demo-ai' | 'demo-local'

declare global { interface Window { _AMapSecurityConfig?: { securityJsCode: string }; AMap?: any } }

const products: Product[] = [
  { id: 'flowpilot', name: 'FlowPilot', tagline: '让团队的重复工作自动消失', pain: '销售与运营团队被重复表格、跟进和周报拖慢', audience: '成长型企业的销售负责人、运营负责人', hook: '30 秒把一段客户跟进录音变成下一步行动清单', color: '#4f46e5' },
  { id: 'voicebox', name: 'VoiceBox AI', tagline: '每个人都有自己的 AI 声音', pain: '品牌内容产出慢，创始人的表达无法规模化', audience: '内容团队、创始人、市场负责人', hook: '当场录 10 秒，生成一段符合品牌语气的开场视频', color: '#0891b2' },
  { id: 'studybuddy', name: 'StudyBuddy', tagline: '把复杂知识变成可行动的学习路径', pain: '学习资料很多，但用户不知道下一步做什么', audience: '高校学生、培训机构、企业学习负责人', hook: '拍一道题，现场生成一张 3 步学习卡片', color: '#ea580c' },
]

const micro = (names: string[], type: string, color: string): MicroSpot[] => names.map((name, index) => ({
  name, distance: [80, 160, 260][index], reason: `${name} 的 ${type} 场景更容易遇到目标人群，现场停留和交流的自然度较高。`, action: `先用一个具体问题打开话题，再用 ${color} 的 30 秒体验钩子演示一个真实动作。`
}))
const raw = (names: string[], type: string): RawPoi[] => names.map((name, index) => ({ name, type, distance: [80, 160, 260][index] }))

const spots: Spot[] = [
  { id: 'hangzhou-tech', name: '梦想小镇·互联网村', district: '余杭区未来科技城', city: '杭州', type: '科技产业园', x: 42, y: 31, lng: 120.001, lat: 30.280, poIs: [{ label: '写字楼/产业园', count: 14, color: '#4f46e5' }, { label: '咖啡/茶饮', count: 9, color: '#f59e0b' }, { label: '餐饮', count: 32, color: '#f97316' }], rawPois: raw(['梦想小镇 A3 共享大厅', '良渚梦栖小镇咖啡街', '创景路沿街午餐区', '梦想小镇创业大街'], '产业园/共享空间'), people: 'AI 创业者、产品经理、增长团队', score: 94, tier: 'S', peak: '工作日 11:30–13:30 / 17:30–19:00', micro: micro(['梦想小镇 A3 共享大厅', '良渚梦栖小镇咖啡街', '创景路沿街午餐区'], '创业园区与共享办公', 'FlowPilot'), opening: '嗨，我在做一个帮团队把重复工作自动变成行动清单的工具。你们平时最费时间的跟进环节是哪一步？我可以现场用 30 秒给你跑一遍。', risk: '午间咖啡区容易拥挤，先观察是否有空桌。避开园区前台和封闭会议区。' },
  { id: 'sh-cbd', name: '张江科学城·科海大厦', district: '浦东新区', city: '上海', type: '核心 CBD 写字楼', x: 70, y: 45, lng: 121.588, lat: 31.207, poIs: [{ label: '写字楼/产业园', count: 21, color: '#4f46e5' }, { label: '咖啡/茶饮', count: 6, color: '#f59e0b' }, { label: '餐饮', count: 18, color: '#f97316' }], rawPois: raw(['科海大厦一层中庭', '祖冲之路园区连廊', '张江创新成果展厅', '科海大厦楼下咖啡店'], '写字楼/产业园'), people: '研发负责人、企业服务采购、技术合伙人', score: 88, tier: 'A', peak: '工作日 10:00–11:30 / 14:00–16:00', micro: micro(['科海大厦一层中庭', '祖冲之路园区连廊', '张江创新成果展厅'], '写字楼公共空间', 'FlowPilot'), opening: '你好，我想请教一个很短的问题。我们把客户会议里的重复动作压缩成 30 秒就能看到的结果，方便让我用你们的场景演示一次吗？', risk: '写字楼闸机严格，优先选择公共中庭与园区展厅。不要在电梯口拦截。' },
  { id: 'bj-community', name: '望京 SOHO·社区商业带', district: '朝阳区', city: '北京', type: '高密度社区底商', x: 27, y: 63, lng: 116.480, lat: 39.990, poIs: [{ label: '社区/住宅', count: 18, color: '#16a34a' }, { label: '餐饮', count: 41, color: '#f97316' }, { label: '咖啡/茶饮', count: 11, color: '#f59e0b' }], rawPois: raw(['SOHO 3Q 社区中庭', '阜通西大街早餐带', '望京街道共享空间', '望京 SOHO 便利店'], '社区/生活服务'), people: '小微企业主、自由职业者、社区店主', score: 81, tier: 'A', peak: '工作日 09:00–10:30 / 15:00–17:00', micro: micro(['SOHO 3Q 社区中庭', '阜通西大街早餐带', '望京街道共享空间'], '社区商业与生活服务', 'FlowPilot'), opening: '早上好，我在附近做一个让小团队少填表、少写周报的小工具。你现在最想自动化的一件小事是什么？我可以马上按你的答案演示。', risk: '社区店主忙碌时段不适合长聊，先问一个问题，得到许可再演示。' },
  { id: 'hz-campus', name: '浙江大学紫金港校区', district: '西湖区', city: '杭州', type: '高校园区', x: 55, y: 73, lng: 120.096, lat: 30.302, poIs: [{ label: '高校/科研', count: 4, color: '#7c3aed' }, { label: '咖啡/茶饮', count: 7, color: '#f59e0b' }, { label: '餐饮', count: 24, color: '#f97316' }], rawPois: raw(['紫金港创客空间', '校友创业咖啡', '启真湖畔共享长桌', '浙江大学创新创业学院'], '高校/科研空间'), people: '学生创业者、科研团队、社团负责人', score: 76, tier: 'B', peak: '工作日 12:00–14:00 / 18:00–20:00', micro: micro(['紫金港创客空间', '校友创业咖啡', '启真湖畔共享长桌'], '高校创新与学习空间', 'StudyBuddy'), opening: '同学你好，我们在做一个把学习资料变成下一步计划的 AI。你愿意拿一道正在卡住的题，让我现场试一下吗？', risk: '校园需要遵守场地规定，优先去公开创客空间，避免打扰课堂和社团活动。' },
]

const initialFootprints: Footprint[] = [
  { id: 'f1', spotId: 'hangzhou-tech', spotName: '梦想小镇·互联网村', city: '杭州', district: '余杭区未来科技城', time: '09:40', reach: 18, leads: 6, feedback: '愿意现场体验', note: '创始人对自动生成跟进清单很感兴趣，约周四线上复测。', x: 42, y: 31, lng: 120.001, lat: 30.280 },
  { id: 'f2', spotId: 'hz-campus', spotName: '浙江大学紫金港校区', city: '杭州', district: '西湖区', time: '14:20', reach: 24, leads: 4, feedback: '先加微信', note: '学生创业团队反馈场景清晰，建议准备校园版模板。', x: 55, y: 73, lng: 120.096, lat: 30.302 },
]

const defaultApi: ApiConfig = { amapKey: '', securityJsCode: '', baseURL: 'https://api.openai.com/v1', apiKey: '', model: 'gpt-4o-mini' }
const categoryColors: Record<string, string> = { '写字楼/产业园': '#4f46e5', '咖啡/茶饮': '#f59e0b', 餐饮: '#f97316', '高校/科研': '#7c3aed', '社区/住宅': '#16a34a', '商圈/商场': '#db2777', 生活服务: '#0891b2', 其他配套: '#94a3b8' }
const sourceLabels: Record<CardSource, string> = { 'amap-ai': '高德实时空间 + AI 推演', 'amap-local': '高德实时空间 + 本地引擎', 'demo-ai': '演示数据 + AI 推演', 'demo-local': '本地演示模式' }

function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : initial } catch { return initial } })
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)) }, [key, value])
  return [value, setValue] as const
}

function classifyPois(rawPois: RawPoi[]): Poi[] {
  const counts = new Map<string, number>()
  rawPois.forEach(poi => {
    const text = `${poi.type} ${poi.name}`
    let label = '其他配套'
    if (/写字楼|产业园|科技园|商务楼|大厦/.test(text)) label = '写字楼/产业园'
    else if (/咖啡|茶饮|奶茶/.test(text)) label = '咖啡/茶饮'
    else if (/高校|大学|学院|科研|研究院|实验室/.test(text)) label = '高校/科研'
    else if (/社区|住宅|小区|公寓/.test(text)) label = '社区/住宅'
    else if (/商场|购物中心|商业街|商圈|百货/.test(text)) label = '商圈/商场'
    else if (/餐厅|餐饮|饭店|火锅|面馆|快餐|小吃/.test(text)) label = '餐饮'
    else if (/银行|药店|便利店|超市|美容|健身|生活服务/.test(text)) label = '生活服务'
    counts.set(label, (counts.get(label) || 0) + 1)
  })
  const categories = Array.from(counts, ([label, count]) => ({ label, count, color: categoryColors[label] || categoryColors.其他配套 }))
  const core = categories.filter(item => item.label !== '其他配套').sort((a, b) => b.count - a.count).slice(0, 4)
  const other = categories.find(item => item.label === '其他配套')
  return [...core, ...(core.length < 4 && other ? [other] : [])].slice(0, 4)
}

function filterNoise(poi: any): boolean {
  const text = `${poi?.name || ''} ${poi?.type || ''}`
  return !/停车场|出入口|公共厕所|洗手间|ATM|门牌|加油站|充电站|公交站|地铁站/.test(text)
}

function normalizePoiName(value: string): string {
  return value.toLocaleLowerCase().replace(/[\s·•,，。/\\()（）\[\]【】{}《》:：'’`“”\"-]/g, '')
}

function poiNameMatches(candidate: string, realName: string): boolean {
  const candidateName = normalizePoiName(candidate)
  const rawName = normalizePoiName(realName)
  if (!candidateName || !rawName) return false
  if (candidateName.includes(rawName) || rawName.includes(candidateName)) return true
  const shorter = candidateName.length <= rawName.length ? candidateName : rawName
  const longer = candidateName.length <= rawName.length ? rawName : candidateName
  if (shorter.length < 4) return false
  const shared = new Set([...shorter].filter(character => longer.includes(character))).size
  return shared >= Math.max(3, Math.ceil(shorter.length * 0.6))
}

function sortFootprintsChronologically(a: Footprint, b: Footprint): number {
  return a.time.localeCompare(b.time) || a.id.localeCompare(b.id)
}

function normalizeModelMicroSpots(value: unknown, rawPois: RawPoi[], fallback: MicroSpot[], product: Product): MicroSpot[] {
  const candidates = Array.isArray(value) ? value : []
  const accepted: MicroSpot[] = []
  candidates.forEach(candidate => {
    const item = typeof candidate === 'string' ? { name: candidate } : (candidate as Record<string, unknown> | null)
    if (!item) return
    const candidateName = typeof item.name === 'string' ? item.name.trim() : ''
    const rawPoi = rawPois.find(poi => candidateName && poiNameMatches(candidateName, poi.name))
    if (rawPois.length && !rawPoi) return
    const name = candidateName || rawPoi?.name || ''
    if (!name) return
    const distance = Number(item.distance ?? rawPoi?.distance)
    const lng = Number(item.lng ?? rawPoi?.lng)
    const lat = Number(item.lat ?? rawPoi?.lat)
    accepted.push({
      name,
      distance: Number.isFinite(distance) ? distance : undefined,
      reason: typeof item.reason === 'string' && item.reason.trim() ? item.reason : `${name} 的人流和停留节奏适合先交流再体验，现场更容易遇到${product.audience}。`,
      action: typeof item.action === 'string' && item.action.trim() ? item.action : `先询问一个与“${product.pain}”有关的问题，再现场演示“${product.hook}”。`,
      lng: Number.isFinite(lng) ? lng : undefined,
      lat: Number.isFinite(lat) ? lat : undefined,
    })
  })
  const seen = new Set<string>()
  return [...accepted, ...fallback].filter(item => {
    const key = normalizePoiName(item.name)
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  }).slice(0, 3)
}

function buildFallbackBattleCard(spot: Spot, product: Product, radius = 500): Pick<Spot, 'people' | 'score' | 'tier' | 'peak' | 'micro' | 'opening' | 'risk'> {
  const normalizeCategory = (label: string) => label === '写字楼' ? '写字楼/产业园' : label === '咖啡' ? '咖啡/茶饮' : label === '高校' ? '高校/科研' : label === '社区' ? '社区/住宅' : label
  const categoryCounts = Object.fromEntries(spot.poIs.map(item => [normalizeCategory(item.label), item.count]))
  const rawPois = (spot.rawPois || []).filter(item => item.name)
  const baseMicro = rawPois.slice(0, 3)
  const typeHint = categoryCounts['高校/科研'] ? '学生创业者、科研团队与社团负责人' : categoryCounts['社区/住宅'] ? '小微企业主、店主与社区服务者' : categoryCounts['写字楼/产业园'] ? '企业负责人、销售运营团队与技术决策者' : '园区创业者、周边服务商与主动探索新工具的人群'
  const productBoost = product.audience.includes('学生') && categoryCounts['高校/科研'] ? 14 : product.audience.includes('销售') && categoryCounts['写字楼/产业园'] ? 14 : product.audience.includes('内容') && categoryCounts['咖啡/茶饮'] ? 10 : 5
  const density = Math.min(18, spot.poIs.reduce((sum, item) => sum + item.count, 0) / 4)
  const score = Math.max(58, Math.min(98, Math.round(60 + density + productBoost)))
  const tier = score >= 90 ? 'S' : score >= 80 ? 'A' : score >= 70 ? 'B' : 'C'
  const peak = categoryCounts['写字楼/产业园'] ? '工作日 10:00–11:30 / 14:00–16:30' : categoryCounts['高校/科研'] ? '工作日 12:00–14:00 / 18:00–20:00' : '工作日 09:30–11:00 / 15:00–18:00'
  const microSpots: MicroSpot[] = baseMicro.map((poi, index) => ({ name: poi.name, distance: poi.distance, lng: poi.lng, lat: poi.lat, reason: `${poi.name} 位于${spot.type}的 ${index === 0 ? '核心停留区' : index === 1 ? '自然交流区' : '午间或换场区'}，更容易遇到${typeHint}。`, action: `先观察 10 秒，询问对方是否有“${product.pain}”的场景，再现场演示“${product.hook}”。` }))
  while (microSpots.length < 3) {
    const name = `${spot.name} ${['公共交流区', '咖啡/茶饮区', '沿街餐饮区'][microSpots.length]}`
    microSpots.push({ name, reason: `${name} 是${spot.type}中更适合短暂停留的区域，适合从场景问题切入。`, action: `先问一个轻量问题，再用“${product.hook}”完成 30 秒体验。` })
  }
  return { people: `${typeHint}。与 ${product.audience} 的匹配度较高。`, score, tier, peak: `${peak} · ${radius}m 内`, micro: microSpots, opening: `你好，我在${spot.name}附近做 ${product.name}。我们专门解决“${product.pain}”这个问题，${product.hook}。你愿意用自己的场景让我现场跑一遍吗？`, risk: categoryCounts['写字楼/产业园'] ? '优先选择公共中庭、咖啡区或园区共享空间，先征得同意再演示，避开闸机和电梯口。' : categoryCounts['高校/科研'] ? '优先选择公开创客空间和公共长桌，避开课堂、考试和社团活动。' : '先观察现场节奏，先问一个问题再演示，避免在高峰收银或拥挤通道停留。' }
}

function readLngLat(value: any): { lng: number; lat: number } | null {
  const lng = typeof value?.getLng === 'function' ? value.getLng() : Number(value?.lng)
  const lat = typeof value?.getLat === 'function' ? value.getLat() : Number(value?.lat)
  return Number.isFinite(lng) && Number.isFinite(lat) ? { lng, lat } : null
}

function App() {
  const [product, setProduct] = useStored<Product>('meetpoint-product', products[0])
  const [api, setApi] = useStored<ApiConfig>('meetpoint-api', defaultApi)
  const [selected, setSelected] = useStored<Spot>('meetpoint-selected-spot', spots[0])
  const [footprints, setFootprints] = useStored<Footprint[]>('meetpoint-footprints', initialFootprints)
  const [activeTab, setActiveTab] = useState<'strike' | 'footprints'>('strike')
  const [showApi, setShowApi] = useState(false)
  const [showCheckin, setShowCheckin] = useState(false)
  const [showProductEditor, setShowProductEditor] = useState(false)
  const [showProductMenu, setShowProductMenu] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [search, setSearch] = useState('')
  const [loadingCard, setLoadingCard] = useState(false)
  const [showRadar, setShowRadar] = useState(false)
  const [footprintMode, setFootprintMode] = useState(false)
  const [review, setReview] = useState('')
  const [generatingReview, setGeneratingReview] = useState(false)
  const [mapLayerMode, setMapLayerMode] = useState<'standard' | 'satellite' | 'traffic'>('standard')
  const [showMapLabels, setShowMapLabels] = useState(true)
  const [showProbeCircle, setShowProbeCircle] = useState(true)
  const [probeRadius, setProbeRadius] = useState(500)
  const [copied, setCopied] = useState<CopyTarget>(null)
  const [cardSource, setCardSource] = useState<CardSource>(api.amapKey ? 'amap-local' : 'demo-local')
  const [amapReady, setAmapReady] = useState(false)
  const [amapFailed, setAmapFailed] = useState(false)
  const [notice, setNotice] = useState('')
  const [expandedMicro, setExpandedMicro] = useState<number | null>(0)

  const mapRef = useRef<HTMLDivElement>(null)
  const amapMapRef = useRef<any>(null)
  const amapMarkerRef = useRef<any>(null)
  const amapCircleRef = useRef<any>(null)
  const amapMicroMarkerRef = useRef<any>(null)
  const amapLayerRef = useRef<any>(null)
  const footprintMarkersRef = useRef<any[]>([])
  const footprintPolylineRef = useRef<any>(null)
  const productRef = useRef(product)
  const apiRef = useRef(api)
  const selectedRef = useRef(selected)
  const footprintsRef = useRef(footprints)
  const footprintModeRef = useRef(footprintMode)
  const showProbeCircleRef = useRef(showProbeCircle)
  const probeRadiusRef = useRef(probeRadius)
  const copyTimerRef = useRef<number | null>(null)
  const productInitializedRef = useRef(false)

  const isRealMap = Boolean(api.amapKey) && amapReady && !amapFailed
  const totalReach = footprints.reduce((sum, item) => sum + item.reach, 0)
  const totalLeads = footprints.reduce((sum, item) => sum + item.leads, 0)
  const conversion = totalReach ? Math.round(totalLeads / totalReach * 100) : 0
  const filteredSpots = useMemo(() => spots.filter(spot => `${spot.name}${spot.city}${spot.type}`.toLowerCase().includes(search.toLowerCase())), [search])
  const mapLayerLabel = mapLayerMode === 'standard' ? '标准' : mapLayerMode === 'satellite' ? '卫星' : '路况'
  const mapStatusText = isRealMap ? '高德地图已连接' : api.amapKey && !amapFailed ? '高德地图加载中' : '沉浸式演示模式'
  const orderedFootprints = useMemo(() => [...footprints].sort(sortFootprintsChronologically), [footprints])

  useEffect(() => { productRef.current = product }, [product])
  useEffect(() => {
    const fresh = spots.find(spot => spot.id === selected.id)
    if (fresh) {
      setSelected(fresh)
      generateBattleCard(fresh)
    }
    setFootprints(current => current.map(item => {
      const spot = spots.find(point => point.id === item.spotId)
      return { ...item, district: item.district || spot?.district || '', lng: item.lng ?? spot?.lng, lat: item.lat ?? spot?.lat }
    }))
  }, [])
  useEffect(() => { apiRef.current = api }, [api])
  useEffect(() => { selectedRef.current = selected }, [selected])
  useEffect(() => { footprintsRef.current = footprints }, [footprints])
  useEffect(() => { footprintModeRef.current = footprintMode }, [footprintMode])
  useEffect(() => { showProbeCircleRef.current = showProbeCircle; if (amapCircleRef.current) showProbeCircle ? amapCircleRef.current.show() : amapCircleRef.current.hide() }, [showProbeCircle])
  useEffect(() => { probeRadiusRef.current = probeRadius }, [probeRadius])

  function showNotice(message: string) { setNotice(message) }
  function clearAmapOverlays() {
    const map = amapMapRef.current
    if (map) {
      if (amapMarkerRef.current) map.remove(amapMarkerRef.current)
      if (amapCircleRef.current) map.remove(amapCircleRef.current)
      if (amapMicroMarkerRef.current) map.remove(amapMicroMarkerRef.current)
      footprintMarkersRef.current.forEach(marker => map.remove(marker))
      if (footprintPolylineRef.current) map.remove(footprintPolylineRef.current)
      if (amapLayerRef.current) map.remove(amapLayerRef.current)
    }
    amapMarkerRef.current = null
    amapCircleRef.current = null
    amapMicroMarkerRef.current = null
    footprintMarkersRef.current = []
    footprintPolylineRef.current = null
    amapLayerRef.current = null
  }

  function renderAmapSelection(spot: Spot, radius = probeRadiusRef.current) {
    const map = amapMapRef.current
    const AMap = window.AMap
    if (!map || !AMap || !Number.isFinite(spot.lng) || !Number.isFinite(spot.lat)) return
    probeRadiusRef.current = radius
    setProbeRadius(current => current === radius ? current : radius)
    if (amapMarkerRef.current) map.remove(amapMarkerRef.current)
    if (amapCircleRef.current) map.remove(amapCircleRef.current)
    const position = [spot.lng, spot.lat]
    amapMarkerRef.current = new AMap.Marker({ map, position, title: spot.name, label: { content: spot.name, direction: 'top' } })
    amapCircleRef.current = new AMap.Circle({ map, center: position, radius, strokeColor: '#4f46e5', strokeWeight: 2, strokeOpacity: 0.7, fillColor: '#6366f1', fillOpacity: 0.12 })
    if (!showProbeCircleRef.current) amapCircleRef.current.hide()
    map.setZoomAndCenter(15, position, true)
  }

  function focusMicroSpot(item: MicroSpot) {
    setExpandedMicro(selected.micro.indexOf(item))
    if (!isRealMap || !amapMapRef.current || !window.AMap || item.lng === undefined || item.lat === undefined) return
    if (amapMicroMarkerRef.current) amapMapRef.current.remove(amapMicroMarkerRef.current)
    amapMicroMarkerRef.current = new window.AMap.Marker({ map: amapMapRef.current, position: [item.lng, item.lat], title: item.name, label: { content: item.name, direction: 'top' } })
    amapMapRef.current.setZoomAndCenter(17, [item.lng, item.lat], true)
  }

  function renderAmapFootprints() {
    const map = amapMapRef.current
    const AMap = window.AMap
    if (!map || !AMap) return
    footprintMarkersRef.current.forEach(marker => map.remove(marker))
    if (footprintPolylineRef.current) map.remove(footprintPolylineRef.current)
    footprintMarkersRef.current = []
    footprintPolylineRef.current = null
    if (!footprintModeRef.current) return
    const points = [...footprintsRef.current].filter(item => Number.isFinite(item.lng) && Number.isFinite(item.lat)).sort(sortFootprintsChronologically)
    const path: number[][] = []
    points.forEach((item, index) => {
      const rate = item.reach ? item.leads / item.reach : 0
      const color = rate >= 0.3 ? '#16a34a' : rate >= 0.15 ? '#f97316' : '#dc2626'
      const content = `<div style="width:24px;height:24px;border-radius:50%;border:3px solid #fff;background:${color};color:#fff;display:grid;place-items:center;font-size:11px;font-weight:800;box-shadow:0 3px 9px #0f172a44">${index + 1}</div>`
      const position = [item.lng as number, item.lat as number]
      path.push(position)
      footprintMarkersRef.current.push(new AMap.Marker({ map, position, content, offset: new AMap.Pixel(-12, -12), title: item.spotName }))
    })
    if (path.length > 1) footprintPolylineRef.current = new AMap.Polyline({ map, path, strokeColor: '#f97316', strokeWeight: 4, strokeOpacity: 0.75, showDir: true })
  }

  function applyAmapLayer() {
    const map = amapMapRef.current
    const AMap = window.AMap
    if (!map || !AMap) return
    if (amapLayerRef.current) map.remove(amapLayerRef.current)
    amapLayerRef.current = null
    if (mapLayerMode === 'satellite' && AMap.TileLayer?.Satellite) amapLayerRef.current = new AMap.TileLayer.Satellite({ zIndex: 5 })
    if (mapLayerMode === 'traffic' && AMap.TileLayer?.Traffic) amapLayerRef.current = new AMap.TileLayer.Traffic({ autoRefresh: true, zIndex: 6 })
    if (amapLayerRef.current) map.add(amapLayerRef.current)
  }

  useEffect(() => { applyAmapLayer() }, [mapLayerMode, isRealMap])
  useEffect(() => { renderAmapFootprints() }, [footprintMode, footprints])

  async function generateBattleCard(spot: Spot, radius = probeRadiusRef.current) {
    const currentProduct = productRef.current
    const fallback = buildFallbackBattleCard(spot, currentProduct, radius)
    const realSpatialSource = isRealMap || Boolean(amapMapRef.current)
    setProbeRadius(radius)
    probeRadiusRef.current = radius
    setSelected({ ...spot, ...fallback })
    setActiveTab('strike')
    setExpandedMicro(0)
    setShowRadar(true)
    setLoadingCard(true)
    setCardSource(realSpatialSource ? 'amap-local' : 'demo-local')
    renderAmapSelection(spot, radius)
    const currentApi = apiRef.current
    if (currentApi.apiKey) {
      try {
        const response = await fetch(`${currentApi.baseURL.replace(/\/$/, '')}/chat/completions`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${currentApi.apiKey}` }, body: JSON.stringify({ model: currentApi.model, temperature: 0.35, messages: [{ role: 'system', content: '你是线下 AI 产品地推顾问。返回 JSON。micro 是结构化数组，每项包含 name、distance、reason、action、lng、lat。name 必须优先使用 rawPois 中的真实名称，允许保留括号、楼层或补充说明，只要与 rawPois.name 模糊匹配。' }, { role: 'user', content: JSON.stringify({ product: currentProduct, location: { name: spot.name, city: spot.city, district: spot.district, type: spot.type }, poIs: spot.poIs, rawPois: spot.rawPois || [] }) }] }) })
        if (!response.ok) {
          showNotice(`大模型请求失败（HTTP ${response.status}），已自动回退到本地点位引擎。`)
        } else {
          const payload = await response.json()
          const content = payload?.choices?.[0]?.message?.content
          if (!content) {
            showNotice('大模型返回为空，已自动回退到本地点位引擎。')
          } else {
            const parsed = JSON.parse(String(content).replace(/^```(?:json)?\s*|\s*```$/g, ''))
            const modelMicro = normalizeModelMicroSpots(parsed.micro, spot.rawPois || [], fallback.micro, currentProduct)
            const card = { ...fallback, people: parsed.people || fallback.people, score: Number(parsed.score) || fallback.score, tier: parsed.tier || fallback.tier, peak: parsed.peak || fallback.peak, micro: modelMicro.length === 3 ? modelMicro : fallback.micro, opening: parsed.opening || fallback.opening, risk: parsed.risk || fallback.risk }
            setSelected(current => current.id === spot.id ? { ...spot, ...card } : current)
            setCardSource(realSpatialSource ? 'amap-ai' : 'demo-ai')
          }
        }
      } catch {
        showNotice('大模型返回内容无法解析，已自动回退到本地点位引擎。')
      }
    } else {
      setCardSource(realSpatialSource ? 'amap-local' : 'demo-local')
      await new Promise(resolve => window.setTimeout(resolve, 650))
    }
    setShowRadar(false)
    setLoadingCard(false)
  }
  function resolveRealPoint(rawPosition: any, seed?: { name?: string; type?: string; address?: string }) {
    const AMap = window.AMap
    const coords = readLngLat(rawPosition)
    if (!AMap || !coords) return
    setShowRadar(true)
    setLoadingCard(true)
    AMap.plugin(['AMap.Geocoder', 'AMap.PlaceSearch'], () => {
      const geocoder = new AMap.Geocoder()
      const position = new AMap.LngLat(coords.lng, coords.lat)
      geocoder.getAddress(position, (geoStatus: string, geoResult: any) => {
        if (geoStatus !== 'complete') showNotice('高德逆地理编码失败，请检查 Key 或安全密钥，已使用坐标和本地引擎回退。')
        const regeocode = geoResult?.regeocode || {}
        const component = regeocode.addressComponent || {}
        const city = Array.isArray(component.city) ? component.city[0] : component.city || component.province || '实时地图'
        const districtName = Array.isArray(component.district) ? component.district[0] : component.district || component.township || ''
        const aoiName = regeocode.aois?.[0]?.name || ''
        const formattedAddress = regeocode.formattedAddress || seed?.address || `${coords.lng.toFixed(5)}, ${coords.lat.toFixed(5)}`
        const placeSearch = new AMap.PlaceSearch({ pageSize: 50, pageIndex: 1 })
        const queryPois = (radius: number) => placeSearch.searchNearBy('', position, radius, (poiStatus: string, poiResult: any) => {
          if (poiStatus !== 'complete') showNotice('高德周边 POI 检索失败，请检查 Key 或配额，已使用本地点位引擎回退。')
          const allPois = (poiResult?.poiList?.pois || []).filter(filterNoise)
          const effectiveRadius = radius === 500 && allPois.length < 5 ? 1000 : radius
          if (effectiveRadius !== radius) { setProbeRadius(1000); setShowRadar(true); queryPois(1000); return }
          setProbeRadius(effectiveRadius)
          const rawPois: RawPoi[] = allPois.slice(0, 15).map((poi: any) => { const location = readLngLat(poi.location); return { name: poi.name || '未命名 POI', type: poi.type || '周边场所', address: poi.address || undefined, distance: Number.isFinite(Number(poi.distance)) ? Number(poi.distance) : undefined, lng: location?.lng, lat: location?.lat } })
          const name = seed?.name || aoiName || formattedAddress
          const dynamic: Spot = { id: `amap-${Date.now()}`, name, district: [districtName, aoiName, formattedAddress].filter(Boolean).filter((item, index, array) => array.indexOf(item) === index).join(' · '), city, type: seed?.type || '实时空间点', x: 50, y: 50, lng: coords.lng, lat: coords.lat, poIs: classifyPois(rawPois), rawPois, people: '', score: 0, tier: 'C', peak: '', micro: [], opening: '', risk: '' }
          generateBattleCard(dynamic, effectiveRadius)
        })
        queryPois(500)
      })
    })
  }

  useEffect(() => {
    const scriptId = 'amap-js-sdk'
    setAmapReady(false)
    setAmapFailed(false)
    document.getElementById(scriptId)?.remove()
    clearAmapOverlays()
    amapMapRef.current?.destroy()
    amapMapRef.current = null
    if (!api.amapKey || !mapRef.current) {
      setCardSource('demo-local')
      return
    }
    window._AMapSecurityConfig = { securityJsCode: api.securityJsCode }
    let cancelled = false
    const script = document.createElement('script')
    script.id = scriptId
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${api.amapKey}`
    script.async = true
    script.onerror = () => {
      if (cancelled) return
      setAmapFailed(true)
      setAmapReady(false)
      setCardSource('demo-local')
      showNotice('高德地图脚本加载失败（Key 或域名白名单无效），已自动回退到演示模式。')
    }
    script.onload = () => {
      if (cancelled || !window.AMap || !mapRef.current) return
      try {
        const map = new window.AMap.Map(mapRef.current, { zoom: 12, center: [selectedRef.current.lng, selectedRef.current.lat], viewMode: '2D' })
        amapMapRef.current = map
        setAmapReady(true)
        setCardSource('amap-local')
        map.on('click', (event: any) => resolveRealPoint(event.lnglat))
        window.setTimeout(() => { renderAmapSelection(selectedRef.current); renderAmapFootprints(); applyAmapLayer() }, 0)
      } catch {
        setAmapFailed(true)
        setAmapReady(false)
        setCardSource('demo-local')
        showNotice('高德地图实例初始化失败，已自动回退到演示模式。')
      }
    }
    document.body.appendChild(script)
    return () => { cancelled = true; script.onload = null; script.onerror = null; script.remove(); clearAmapOverlays(); amapMapRef.current?.destroy(); amapMapRef.current = null }
  }, [api.amapKey, api.securityJsCode])

  useEffect(() => { if (!productInitializedRef.current) { productInitializedRef.current = true; return }; if (selected.id) generateBattleCard(selected) }, [product])
  function selectSpot(spot: Spot) { setShowSearch(false); generateBattleCard(spot) }
  function searchAmapPlace() {
    const AMap = window.AMap
    if (!isRealMap || !AMap || !search.trim()) return
    AMap.plugin(['AMap.PlaceSearch'], () => {
      const placeSearch = new AMap.PlaceSearch({ pageSize: 5, pageIndex: 1 })
      placeSearch.search(search.trim(), (status: string, result: any) => {
        if (status !== 'complete') { showNotice('高德地点搜索失败，请检查 Key、密钥或配额。'); return }
        const poi = (result?.poiList?.pois || []).find(filterNoise)
        if (!poi?.location) { showNotice('没有找到可用的真实地点，请换一个搜索词。'); return }
        const location = readLngLat(poi.location)
        if (!location) return
        amapMapRef.current?.setZoomAndCenter(15, [location.lng, location.lat], true)
        setSearch(poi.name || search.trim())
        setShowSearch(false)
        resolveRealPoint(poi.location, { name: poi.name, type: poi.type, address: poi.address })
      })
    })
  }
  function toggleMapLayer() {
    if (!isRealMap) { setShowMapLabels(value => !value); return }
    setMapLayerMode(mode => mode === 'standard' ? 'satellite' : mode === 'satellite' ? 'traffic' : 'standard')
  }
  function copyText(text: string, target: Exclude<CopyTarget, null>) {
    navigator.clipboard?.writeText(text)
    setCopied(target)
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => setCopied(null), 2000)
  }
  function saveCheckin(data: { reach: number; leads: number; feedback: string; note: string }) {
    const item: Footprint = { id: `f-${Date.now()}`, spotId: selected.id, spotName: selected.name, city: selected.city, district: selected.district, time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }), x: selected.x, y: selected.y, lng: selected.lng, lat: selected.lat, ...data }
    setFootprints([item, ...footprints])
    setShowCheckin(false)
    setActiveTab('footprints')
  }
  function deleteFootprint(id: string) { setFootprints(footprints.filter(item => item.id !== id)) }
  function clearFootprints() { if (window.confirm('确定清空今日全部足迹吗？此操作会删除当前浏览器中的演示记录。')) setFootprints([]) }
  function locateFootprint(item: Footprint) {
    const spot = spots.find(point => point.id === item.spotId)
    const target = spot ? { ...spot, lng: item.lng ?? spot.lng, lat: item.lat ?? spot.lat, district: item.district || spot.district } : { ...selected, id: item.spotId, name: item.spotName, city: item.city, district: item.district, lng: item.lng ?? selected.lng, lat: item.lat ?? selected.lat }
    setSelected(target)
    setActiveTab('strike')
    if (isRealMap) renderAmapSelection(target)
  }
  async function generateReview() {
    setGeneratingReview(true)
    const currentApi = apiRef.current
    if (currentApi.apiKey) {
      try {
        const response = await fetch(`${currentApi.baseURL.replace(/\/$/, '')}/chat/completions`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${currentApi.apiKey}` }, body: JSON.stringify({ model: currentApi.model, temperature: 0.4, messages: [{ role: 'system', content: '你是线下地推复盘教练，请输出简洁、可执行的 Markdown 战报。' }, { role: 'user', content: JSON.stringify({ product: productRef.current, footprints, instruction: '按 city 和 district 分组，比较各区域触达、有效线索和转化率，指出高转化区、低效区、最有效破冰点和明日行动建议。' }) }] }) })
        if (!response.ok) showNotice(`复盘大模型请求失败（HTTP ${response.status}），已使用本地复盘引擎。`)
        if (response.ok) {
          const payload = await response.json()
          const content = payload?.choices?.[0]?.message?.content
          if (content) { setReview(content); setGeneratingReview(false); return }
        }
      } catch { showNotice('复盘大模型调用失败，已使用本地复盘引擎。') }
    }
    await new Promise(resolve => window.setTimeout(resolve, 550))
    const grouped = Object.entries(footprints.reduce<Record<string, Footprint[]>>((acc, item) => { const key = `${item.city} · ${item.district || '未分区'}`; (acc[key] ||= []).push(item); return acc }, {})).map(([region, items]) => { const reach = items.reduce((sum, item) => sum + item.reach, 0); const leads = items.reduce((sum, item) => sum + item.leads, 0); return { region, reach, leads, rate: reach ? Math.round(leads / reach * 100) : 0, items } }).sort((a, b) => b.rate - a.rate)
    const best = grouped[0]
    const weakest = grouped[grouped.length - 1]
    const detail = grouped.map(region => `- **${region.region}** ${region.reach} 人触达 / ${region.leads} 条有效线索 / ${region.rate}% 转化\n${region.items.map(item => `  - ${item.time} ${item.spotName}：${item.feedback}。${item.note}`).join('\n')}`).join('\n')
    setReview(`# 今日区域复盘 · ${new Date().toLocaleDateString('zh-CN')}\n\n## 区域对比\n${best ? `高转化区是 **${best.region}**，转化率 ${best.rate}%，共沉淀 ${best.leads} 条有效线索。` : '今天还没有可复盘的区域数据。'} ${weakest && weakest.region !== best?.region ? `需要调整进入方式的区域是 **${weakest.region}**，当前转化率 ${weakest.rate}%。` : ''}\n\n## 足迹明细\n${detail || '- 暂无打卡记录'}\n\n## 明日行动\n1. 优先复访高转化区，沿用已验证的破冰节奏。\n2. 针对低效区缩短开场，先问场景再决定是否演示。\n3. 把现场原声整理成下一轮产品档案和话术更新。`)
    setGeneratingReview(false)
  }

  return <div className="app-shell">
    {notice && <div className="notice-bar"><span>{notice}</span><button onClick={() => setNotice('')}><X size={14} /></button></div>}
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Crosshair size={19} /></div><div><div className="brand-name">meetpoint<span>.ai</span></div><div className="brand-sub">见一面 · AI 线下破冰罗盘</div></div></div>
      <div className="north-star"><Sparkles size={14} /> 线上聊千遍，不如线下见一面</div>
      <div className="top-actions"><div className="demo-pill"><span className={`status-dot ${isRealMap ? 'green' : ''}`} /> {mapStatusText}</div><button className="icon-button" onClick={() => setShowApi(true)} title="API 配置"><Settings2 size={18} /></button><button className="avatar">Y</button></div>
    </header>
    <main className="workspace">
      <section className="map-panel">
        <div className={`map-canvas ${isRealMap ? 'amap-active' : ''}`}>
          <div ref={mapRef} className="amap-mount" />
          {!isRealMap && <div className="demo-map-layer"><div className="map-grid" />{showMapLabels && <><div className="river river-one" /><div className="river river-two" /><div className="map-label label-hz">杭州市</div><div className="map-label label-sh">上海市</div><div className="map-label label-bj">北京市</div>{spots.map(spot => <button key={spot.id} className={`spot-marker ${selected.id === spot.id ? 'selected' : ''}`} style={{ left: `${spot.x}%`, top: `${spot.y}%` }} onClick={() => selectSpot(spot)}><span className="marker-pulse" /><span className="marker-core"><MapPin size={15} /></span><span className="marker-label">{spot.name}</span></button>)}</>}{footprintMode && orderedFootprints.map((item, index) => <div key={item.id} className="footprint-dot" style={{ left: `${item.x}%`, top: `${item.y}%` }}><span>{index + 1}</span></div>)}{footprintMode && orderedFootprints.length > 1 && <svg className="footprint-line" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points={orderedFootprints.map(item => `${item.x},${item.y}`).join(' ')} /></svg>}</div>}
          {!isRealMap && showRadar && showProbeCircle && <div className="radar-ring" style={{ left: `${selected.x}%`, top: `${selected.y}%` }}><span>{probeRadius}m 探测中</span></div>}
          <div className="map-topbar"><div className="search-wrap"><Search size={16} /><input value={search} onChange={event => { setSearch(event.target.value); setShowSearch(true) }} onKeyDown={event => { if (event.key === 'Enter') searchAmapPlace() }} onFocus={() => setShowSearch(true)} placeholder="搜索城市、商圈或地标" /><kbd>⌘ K</kbd>{showSearch && search && <div className="search-results">{filteredSpots.length ? filteredSpots.map(spot => <button key={spot.id} onClick={() => selectSpot(spot)}><MapPin size={14} /><span><b>{spot.name}</b><small>{spot.city} · {spot.type}</small></span><ArrowUpRight size={14} /></button>) : <div className="empty-search">{isRealMap ? '按 Enter 搜索高德地图地点' : '没有匹配点位，点击地图选择实时位置'}</div>}</div>}</div><button className={`map-control ${footprintMode ? 'active' : ''}`} onClick={() => setFootprintMode(value => !value)}><Navigation size={15} /> 今日足迹</button><button className={`map-control ${showProbeCircle ? 'active' : ''}`} onClick={() => setShowProbeCircle(value => !value)}><Radar size={15} /> {probeRadius}m 圈</button><button className="map-control" onClick={toggleMapLayer}><Layers3 size={15} /> {isRealMap ? mapLayerLabel : showMapLabels ? 'POI' : '网格'}</button></div>
          <div className="map-legend"><span><i className="legend-dot blue" /> 高转化点位</span><span><i className="legend-dot orange" /> 今日足迹</span><span><Radar size={13} /> {probeRadius}m 探测半径</span></div>
        </div>
        <div className="product-bar"><div className="product-icon" style={{ background: product.color }}><Zap size={17} /></div><div className="product-info"><div className="eyebrow">当前推广产品</div><div className="product-name">{product.name}<span>{product.tagline}</span></div></div><div className="product-hook"><span>30 秒体验钩子</span>“{product.hook}”</div><button className="product-switch" onClick={() => setShowProductMenu(value => !value)}><ChevronDown size={16} /></button>{showProductMenu && <div className="product-menu">{products.map(item => <button key={item.id} onClick={() => { setProduct(item); setShowProductMenu(false) }}><span className="mini-dot" style={{ background: item.color }} /><span>{item.name}<small>{item.tagline}</small></span>{product.id === item.id && <Check size={15} />}</button>)}<button className="edit-product" onClick={() => { setShowProductMenu(false); setShowProductEditor(true) }}><Plus size={15} /> 编辑自定义档案</button></div>}</div>
      </section>
      <aside className="drawer">
        <div className="drawer-tabs"><button className={activeTab === 'strike' ? 'active' : ''} onClick={() => setActiveTab('strike')}><Target size={16} /> 点位突入作战</button><button className={activeTab === 'footprints' ? 'active' : ''} onClick={() => setActiveTab('footprints')}><Activity size={16} /> 今日足迹 <span className="tab-count">{footprints.length}</span></button></div>
        {activeTab === 'strike' ? <div className="drawer-content">
          <div className="location-head"><div><div className="eyebrow">当前选中位置</div><h1>{selected.name}</h1><p><MapPin size={14} /> {selected.district} · {selected.type}</p></div><button className="round-button" onClick={() => generateBattleCard(selected)}><RefreshCw size={15} /></button></div>
          <div className="source-badge"><span className={`source-dot ${cardSource.includes('amap') ? 'real' : ''}`} /> {sourceLabels[cardSource]}</div>
          <div className="poi-strip">{selected.poIs.map(poi => <div key={poi.label}><span className="poi-count" style={{ color: poi.color }}>{poi.count}</span><span>{poi.label}</span></div>)}<div><span className="poi-count" style={{ color: '#64748b' }}>{probeRadius}m</span><span>探测半径</span></div></div>
          {selected.rawPois?.length ? <div className="raw-poi-strip"><div className="section-title"><MapPin size={14} /> 高德周边真实 POI</div><div className="raw-poi-list">{selected.rawPois.slice(0, 6).map(poi => <span key={`${poi.name}-${poi.distance}`}>{poi.name}{poi.distance ? ` · ${poi.distance}m` : ''}</span>)}</div></div> : null}
          {loadingCard ? <div className="loading-card"><div className="loading-orbit"><Radar size={24} /></div><b>正在生成突入作战卡</b><span>融合真实地址、POI 指纹与当前产品档案…</span><div className="loading-bars"><i /><i /><i /></div></div> : <>
            <div className="card-section score-section"><div><div className="eyebrow">点位契合度</div><div className="score-row"><strong>{selected.score}</strong><span>/100</span><em className={`tier tier-${selected.tier}`}>{selected.tier} 级</em></div></div><div className="score-gauge"><Gauge size={35} /><span>高潜</span></div></div>
            <div className="insight-box"><div className="insight-title"><Users size={15} /> 现场人群画像</div><p>{selected.people}</p><div className="peak"><Clock3 size={14} /><span>出没高峰</span><b>{selected.peak}</b></div></div>
            <div className="card-section"><div className="section-title"><Crosshair size={15} /> 3 个具体落地点</div><div className="micro-list">{selected.micro.map((item, index) => <button key={`${item.name}-${index}`} className={`micro-item ${expandedMicro === index ? 'expanded' : ''}`} onClick={() => { setExpandedMicro(expandedMicro === index ? null : index); focusMicroSpot(item) }}><span>{String(index + 1).padStart(2, '0')}</span><div className="micro-copy"><b>{item.name}</b><small>{item.distance ? `${item.distance}m · ` : ''}{expandedMicro === index ? item.reason : '点击查看为什么选这里'}</small>{expandedMicro === index && <em>{item.action}</em>}</div><ArrowUpRight size={14} /></button>)}</div></div>
            <div className="script-card"><div className="script-head"><div className="section-title"><MessageCircle size={15} /> 30 秒“见一面”开场</div><button onClick={() => copyText(selected.opening, 'script')}><Copy size={14} /> {copied === 'script' ? '已复制 ✓' : '复制'}</button></div><p>“{selected.opening}”</p><div className="script-action"><Sparkles size={14} /> 先问一个问题，获得许可再演示</div></div>
            <div className="risk-card"><div className="section-title"><CircleHelp size={15} /> 防踩坑提醒</div><p>{selected.risk}</p></div>
            <button className="checkin-button" onClick={() => setShowCheckin(true)}><Flag size={17} /> 标记今日已去 · 记录本次见面 <ArrowUpRight size={17} /></button>
          </>}
        </div> : <FootprintView footprints={footprints} totalReach={totalReach} totalLeads={totalLeads} conversion={conversion} review={review} generatingReview={generatingReview} copied={copied} onReview={generateReview} onCopy={() => copyText(review, 'review')} onLocate={locateFootprint} onDelete={deleteFootprint} onClear={clearFootprints} />}
      </aside>
    </main>
    <footer className="statusbar"><span><span className="status-dot green" /> 数据已自动保存至本地</span><span>今天是 {new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' })}</span><span className="footer-right"><BookOpen size={13} /> Meetpoint playbook v0.1</span></footer>
    {showApi && <ApiModal api={api} onSave={value => { setApi(value); setShowApi(false) }} onClose={() => setShowApi(false)} />}
    {showCheckin && <CheckinModal spot={selected} onSave={saveCheckin} onClose={() => setShowCheckin(false)} />}
    {showProductEditor && <ProductModal product={product} onSave={value => { setProduct(value); setShowProductEditor(false) }} onClose={() => setShowProductEditor(false)} />}
  </div>
}

function FootprintView({ footprints, totalReach, totalLeads, conversion, review, generatingReview, copied, onReview, onCopy, onLocate, onDelete, onClear }: { footprints: Footprint[]; totalReach: number; totalLeads: number; conversion: number; review: string; generatingReview: boolean; copied: CopyTarget; onReview: () => void; onCopy: () => void; onLocate: (item: Footprint) => void; onDelete: (id: string) => void; onClear: () => void }) {
  const grouped = footprints.reduce<Record<string, Footprint[]>>((acc, item) => { const key = `${item.city} · ${item.district || '未分区'}`; (acc[key] ||= []).push(item); return acc }, {})
  const groupedEntries = Object.entries(grouped).sort(([, left], [, right]) => {
    const leftLatest = [...left].sort(sortFootprintsChronologically).slice(-1)[0]?.time || ''
    const rightLatest = [...right].sort(sortFootprintsChronologically).slice(-1)[0]?.time || ''
    return rightLatest.localeCompare(leftLatest)
  })
  const newestFirst = [...footprints].sort((a, b) => b.time.localeCompare(a.time))
  return <div className="drawer-content footprint-view"><div className="location-head"><div><div className="eyebrow">今日作战数据</div><h1>足迹与复盘</h1><p><Activity size={14} /> 现场反馈正在沉淀</p></div><div className="footprint-actions"><div className="date-chip">今日</div><button className="clear-footprints" onClick={onClear}><Trash2 size={13} /> 清空</button></div></div><div className="metric-grid"><div><span>已访区域</span><b>{Object.keys(grouped).length}</b></div><div><span>打卡点位</span><b>{footprints.length}</b></div><div><span>总触达</span><b>{totalReach}</b></div><div><span>有效线索</span><b>{totalLeads}</b></div><div><span>转化率</span><b className="green-text">{conversion}%</b></div></div><div className="timeline-head"><div className="section-title"><Navigation size={15} /> 今日时间线</div><span>{footprints.length} 次见面</span></div><div className="timeline">{groupedEntries.map(([region, items]) => <div className="timeline-group" key={region}><div className="group-label"><span>{region}</span><i>{items.length} 点</i></div>{newestFirst.filter(item => items.some(groupItem => groupItem.id === item.id)).map(item => <div className="timeline-item" key={item.id} onClick={() => onLocate(item)}><div className="timeline-time">{item.time}</div><div className="timeline-node" /><div className="timeline-copy"><b>{item.spotName}</b><span>{item.reach} 触达 · {item.leads} 有效线索</span><em>{item.feedback}</em><small>{item.note}</small></div><button className="delete-footprint" onClick={event => { event.stopPropagation(); onDelete(item.id) }} title="删除足迹"><Trash2 size={13} /></button><ArrowUpRight size={15} /></div>)}</div>)}</div>{review ? <div className="review-card"><div className="script-head"><div className="section-title"><BarChart3 size={15} /> 今日区域汇总复盘</div><button onClick={onCopy}><Copy size={14} /> {copied === 'review' ? '已复制 ✓' : '复制 Markdown'}</button></div><pre>{review}</pre></div> : <div className="review-empty"><div className="review-icon"><BarChart3 size={20} /></div><b>把今天走过的路，变成明天的策略</b><span>按区域聚合触达、线索与现场原声，生成一份可直接汇报的战报。</span></div>}<button className="review-button" onClick={onReview} disabled={generatingReview}>{generatingReview ? <><RefreshCw size={16} className="spin" /> 正在汇总今日足迹…</> : <><Sparkles size={16} /> 一键生成今日区域汇总复盘</>}</button></div>
}

function ModalShell({ children, onClose, title, subtitle }: { children: React.ReactNode; onClose: () => void; title: string; subtitle: string }) { return <div className="modal-backdrop"><div className="modal"><div className="modal-head"><div><h2>{title}</h2><p>{subtitle}</p></div><button className="round-button" onClick={onClose}><X size={17} /></button></div>{children}</div></div> }
function ApiModal({ api, onSave, onClose }: { api: ApiConfig; onSave: (value: ApiConfig) => void; onClose: () => void }) { const [draft, setDraft] = useState(api); return <ModalShell title="API 配置" subtitle="接入真实空间数据与大模型，随时可以切回演示模式。" onClose={onClose}><div className="form-section"><div className="form-label"><span>高德地图 JS API 2.0</span><small>留空则使用沉浸式演示地图</small></div><label>Web 端 Key<input value={draft.amapKey} onChange={event => setDraft({ ...draft, amapKey: event.target.value })} placeholder="请输入高德 Web 端 Key" /></label><label>安全密钥 securityJsCode<input value={draft.securityJsCode} onChange={event => setDraft({ ...draft, securityJsCode: event.target.value })} placeholder="请输入安全密钥" /></label></div><div className="form-section"><div className="form-label"><span>OpenAI 兼容大模型</span><small>支持自部署或第三方兼容接口</small></div><label>Base URL<input value={draft.baseURL} onChange={event => setDraft({ ...draft, baseURL: event.target.value })} placeholder="https://api.openai.com/v1" /></label><label>API Key<input type="password" value={draft.apiKey} onChange={event => setDraft({ ...draft, apiKey: event.target.value })} placeholder="sk-..." /></label><label>模型名称<input value={draft.model} onChange={event => setDraft({ ...draft, model: event.target.value })} placeholder="gpt-4o-mini" /></label></div><div className="modal-actions"><button className="ghost-button" onClick={onClose}>取消</button><button className="primary-button" onClick={() => onSave(draft)}><Check size={16} /> 保存配置</button></div></ModalShell> }
function CheckinModal({ spot, onSave, onClose }: { spot: Spot; onSave: (data: { reach: number; leads: number; feedback: string; note: string }) => void; onClose: () => void }) { const [reach, setReach] = useState('12'); const [leads, setLeads] = useState('3'); const [feedback, setFeedback] = useState('愿意现场体验'); const [note, setNote] = useState(''); return <ModalShell title="记录这次见面" subtitle={`${spot.name} · 把现场原声留给明天的自己`} onClose={onClose}><div className="checkin-grid"><label>触达人数<input type="number" value={reach} onChange={event => setReach(event.target.value)} /></label><label>有效线索<input type="number" value={leads} onChange={event => setLeads(event.target.value)} /></label></div><label>现场反馈标签<select value={feedback} onChange={event => setFeedback(event.target.value)}><option>愿意现场体验</option><option>先加微信</option><option>暂时观望</option><option>明确拒绝</option></select></label><label>一句现场原声<textarea value={note} onChange={event => setNote(event.target.value)} placeholder="例如：对方说如果能接入飞书就愿意试用" rows={3} /></label><div className="modal-actions"><button className="ghost-button" onClick={onClose}>稍后再记</button><button className="primary-button" onClick={() => onSave({ reach: Number(reach) || 0, leads: Number(leads) || 0, feedback, note: note || '现场完成一次真实交流。' })}><Flag size={16} /> 保存打卡</button></div></ModalShell> }
function ProductModal({ product, onSave, onClose }: { product: Product; onSave: (value: Product) => void; onClose: () => void }) { const [draft, setDraft] = useState(product); return <ModalShell title="编辑产品档案" subtitle="让每一次点位推荐都围绕同一个清晰的体验钩子。" onClose={onClose}><label>产品名称<input value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label><label>一句话定位<input value={draft.tagline} onChange={event => setDraft({ ...draft, tagline: event.target.value })} /></label><label>目标客群<input value={draft.audience} onChange={event => setDraft({ ...draft, audience: event.target.value })} /></label><label>核心痛点<textarea value={draft.pain} onChange={event => setDraft({ ...draft, pain: event.target.value })} rows={2} /></label><label>30 秒体验钩子<textarea value={draft.hook} onChange={event => setDraft({ ...draft, hook: event.target.value })} rows={2} /></label><div className="modal-actions"><button className="ghost-button" onClick={onClose}>取消</button><button className="primary-button" onClick={() => onSave(draft)}><Check size={16} /> 保存档案</button></div></ModalShell> }

export default App
