import { chefs, menus } from './catalog'
import type {
  BudgetTier,
  ConciergePlan,
  DietaryNeed,
  EventBrief,
  MealPeriod,
  MenuOption,
  OpsPacket,
  OpsTask,
  OrderStatus,
  Proposal,
  Recommendation,
  ServiceType,
} from './types'

const budgetRank: Record<BudgetTier, number> = {
  Premium: 1,
  Ultra: 2,
  Icon: 3,
}

const serviceKeywords: Array<[ServiceType, string[]]> = [
  ['Private Jet', ['jet', 'flight', 'aircraft', 'fbo', 'passenger', 'tail']],
  ['Superyacht', ['yacht', 'marina', 'steward', 'galley', 'owner']],
  ['Cruise Charter', ['cruise', 'charter', 'embarkation', 'terminal', 'manifest']],
  ['Villa Event', ['villa', 'estate', 'house', 'residence']],
]

const mealKeywords: Array<[MealPeriod, string[]]> = [
  ['Breakfast', ['breakfast', 'brunch', 'morning']],
  ['Lunch', ['lunch', 'midday']],
  ['Dinner', ['dinner', 'supper', 'evening']],
  ['Canapes', ['canape', 'canapes', 'cocktail', 'reception']],
  ['Dessert', ['dessert', 'cake', 'sweet']],
  ['Beverage', ['champagne', 'wine', 'zero-proof', 'drink', 'beverage', 'tea']],
]

const dietKeywords: Array<[DietaryNeed, string[]]> = [
  ['vegetarian', ['vegetarian']],
  ['vegan', ['vegan', 'plant-based']],
  ['pescatarian', ['pescatarian']],
  ['gluten-free', ['gluten-free', 'gluten free', 'celiac']],
  ['dairy-free', ['dairy-free', 'dairy free']],
  ['nut-free', ['nut-free', 'nut free', 'tree nut', 'peanut']],
  ['kosher-style', ['kosher-style', 'kosher style', 'kosher']],
  ['halal-friendly', ['halal']],
  ['low-sodium', ['low-sodium', 'low sodium']],
  ['kid-friendly', ['children', 'kids', 'child-friendly', 'family']],
  ['no shellfish', ['no shellfish', 'shellfish allergy']],
]

const cuisineKeywords = [
  'French',
  'Japanese',
  'Mediterranean',
  'Caribbean',
  'Wellness',
  'Italian',
  'Californian',
  'Korean',
  'Indian Ocean',
  'Middle Eastern',
]

export function draftBriefFromText(text: string, base: EventBrief): EventBrief {
  const normalized = text.toLowerCase()
  const guestsMatch = normalized.match(
    /(\d{1,3})\s*(?:passengers|guests|pax|people|vip|executives|children)?/,
  )
  const routeMatch = text.match(
    /(?:from\s+)?([A-Z][A-Za-z .'-]+?)\s+(?:to|->)\s+([A-Z][A-Za-z .'-]+?)(?:\.|,| for| with| on|$)/,
  )

  const serviceType =
    serviceKeywords.find(([, words]) => words.some((word) => normalized.includes(word)))?.[0] ??
    base.serviceType

  const mealPeriods = mealKeywords
    .filter(([, words]) => words.some((word) => normalized.includes(word)))
    .map(([period]) => period)

  const dietary = dietKeywords
    .filter(([, words]) => words.some((word) => normalized.includes(word)))
    .map(([diet]) => diet)

  const preferredCuisines = cuisineKeywords.filter((cuisine) =>
    normalized.includes(cuisine.toLowerCase()),
  )

  const allergies = [
    normalized.includes('shellfish') ? 'shellfish' : '',
    normalized.includes('peanut') ? 'peanut' : '',
    normalized.includes('tree nut') ? 'tree nut' : '',
    normalized.includes('sesame') ? 'sesame' : '',
  ].filter(Boolean)

  const occasion =
    ['anniversary', 'birthday', 'retreat', 'wedding', 'family', 'board', 'owner']
      .find((word) => normalized.includes(word))
      ?.replace(/^./, (letter) => letter.toUpperCase()) ?? base.occasion

  const budgetTier = normalized.includes('icon') || normalized.includes('ultra luxury')
    ? 'Icon'
    : normalized.includes('premium')
      ? 'Premium'
      : normalized.includes('luxury') || normalized.includes('high end')
        ? 'Ultra'
        : base.budgetTier

  return {
    ...base,
    serviceType,
    guests: guestsMatch ? Number(guestsMatch[1]) : base.guests,
    route: {
      ...base.route,
      origin: routeMatch?.[1]?.trim() ?? base.route.origin,
      destination: routeMatch?.[2]?.trim() ?? base.route.destination,
    },
    occasion,
    budgetTier,
    mealPeriods: mealPeriods.length ? unique(mealPeriods) : base.mealPeriods,
    dietary: dietary.length ? unique(dietary) : base.dietary,
    allergies: allergies.length ? unique(allergies) : base.allergies,
    preferredCuisines: preferredCuisines.length
      ? unique(preferredCuisines)
      : base.preferredCuisines,
    notes: text,
  }
}

export function buildConciergePlan(
  brief: EventBrief,
  options: { now?: string; status?: OrderStatus } = {},
): ConciergePlan {
  const now = options.now ?? new Date().toISOString()
  const recommendations = menus
    .map((menu) => scoreMenu(menu, brief, now))
    .sort((a, b) => b.score - a.score)

  const primary = recommendations[0]
  const proposal = buildProposal(brief, primary, now)
  const opsPacket = buildOpsPacket(brief, primary, options.status ?? 'Proposed', now)

  return {
    brief,
    recommendations,
    proposal,
    opsPacket,
    questions: buildQuestions(brief, primary),
  }
}

export function scoreMenu(menu: MenuOption, brief: EventBrief, now: string): Recommendation {
  const chef = chefs.find((candidate) => candidate.id === menu.chefId)
  if (!chef) {
    throw new Error(`Missing chef for menu ${menu.id}`)
  }

  let score = 50
  const reasons: string[] = []
  const warnings: string[] = []
  const substitutions: string[] = []

  if (menu.serviceTypes.includes(brief.serviceType)) {
    score += 18
    reasons.push(`Built for ${brief.serviceType.toLowerCase()} service`)
  } else {
    score -= 18
    warnings.push(`Requires adaptation for ${brief.serviceType.toLowerCase()} service`)
  }

  const matchedMeals = brief.mealPeriods.filter((period) => menu.mealPeriods.includes(period))
  if (matchedMeals.length) {
    score += matchedMeals.length * 5
    reasons.push(`Covers ${matchedMeals.join(', ').toLowerCase()}`)
  } else {
    score -= 10
    warnings.push('Meal period needs custom planning')
  }

  const matchedCuisines = brief.preferredCuisines.filter((cuisine) =>
    menu.cuisines.includes(cuisine),
  )
  if (matchedCuisines.length) {
    score += matchedCuisines.length * 7
    reasons.push(`Matches ${matchedCuisines.join(' and ')} preference`)
  }

  const normalizedAllergens = menu.allergens.map(normalize)
  for (const allergy of brief.allergies) {
    if (hasAllergenConflict(normalizedAllergens, allergy)) {
      score -= 95
      warnings.push(`Allergen conflict: ${allergy}`)
    }
  }

  for (const diet of brief.dietary) {
    if (menu.dietFriendly.includes(diet)) {
      score += 6
      reasons.push(`Supports ${diet}`)
    } else {
      score -= 7
      substitutions.push(`Create ${diet} variant`)
    }
  }

  if (brief.dislikes.some((dislike) => menu.courses.join(' ').toLowerCase().includes(dislike))) {
    score -= 8
    substitutions.push('Remove disliked ingredient from final spec')
  }

  if (brief.guests <= menu.maxGuests && brief.guests <= chef.maxGuests) {
    score += 9
    reasons.push(`Capacity fits ${brief.guests} guests`)
  } else {
    score -= 45
    warnings.push(`Capacity limit ${Math.min(menu.maxGuests, chef.maxGuests)} guests`)
  }

  const hoursAvailable = hoursUntil(brief.deliveryDate, now)
  const requiredLead = Math.max(menu.prepTimeHours, chef.leadTimeHours)
  if (hoursAvailable >= requiredLead) {
    score += 8
    reasons.push(`${Math.round(hoursAvailable)}h lead time available`)
    if (hoursAvailable < 36) {
      score -= 6
      warnings.push('Lead time short: compressed under 36h')
    }
  } else {
    score -= 35
    warnings.push(`Lead time short by ${Math.ceil(requiredLead - hoursAvailable)}h`)
  }

  const budgetDelta = budgetRank[brief.budgetTier] - budgetRank[menu.priceTier]
  if (budgetDelta >= 0) {
    score += 5
  } else {
    score -= Math.abs(budgetDelta) * 8
    warnings.push(`Above ${brief.budgetTier.toLowerCase()} budget tier`)
  }

  const occasionWords = brief.occasion.toLowerCase().split(/\W+/)
  if (occasionWords.some((word) => word.length > 3 && menu.tags.includes(word))) {
    score += 5
    reasons.push('Occasion fit')
  }

  return {
    menu,
    chef,
    score: Math.max(-100, Math.round(score)),
    reasons: unique(reasons).slice(0, 5),
    warnings: unique(warnings),
    substitutions: unique(substitutions).slice(0, 4),
    estimate: estimateMenu(menu, brief),
  }
}

export function estimateMenu(menu: MenuOption, brief: EventBrief): number {
  const serviceFee = brief.serviceType === 'Cruise Charter' ? 2800 : 1450
  const logisticsFee =
    brief.serviceType === 'Private Jet'
      ? 950
      : brief.serviceType === 'Superyacht'
        ? 1200
        : brief.serviceType === 'Villa Event'
          ? 850
          : 1800
  const dietaryFee = brief.dietary.length * 85

  return Math.round(menu.basePricePerGuest * brief.guests + serviceFee + logisticsFee + dietaryFee)
}

function buildProposal(brief: EventBrief, recommendation: Recommendation, now: string): Proposal {
  const validUntil = new Date(new Date(now).getTime() + 24 * 60 * 60 * 1000).toISOString()
  return {
    headline: `${recommendation.menu.title} for ${brief.clientName}`,
    clientSummary: `${brief.guests} guests, ${brief.serviceType.toLowerCase()}, ${brief.route.origin} to ${brief.route.destination}, ${brief.serviceWindow.toLowerCase()}.`,
    inclusions: [
      `${recommendation.chef.name}, ${recommendation.chef.title}`,
      recommendation.menu.packaging,
      recommendation.menu.beveragePairing,
      'Allergen-aware labels, crew notes, and event handoff sheet',
    ],
    estimate: recommendation.estimate,
    deposit: Math.round(recommendation.estimate * 0.5),
    validUntil,
    nextActions: [
      'Confirm passenger count and handoff time',
      'Approve menu and substitutions',
      'Collect final tail, berth, or terminal details',
    ],
  }
}

function buildOpsPacket(
  brief: EventBrief,
  recommendation: Recommendation,
  status: OrderStatus,
  now: string,
): OpsPacket {
  const tasks = buildTimeline(brief, recommendation, status, now)
  const labels = [
    `${brief.clientName} / ${brief.serviceType}`,
    `${brief.guests} guests / ${brief.route.origin} to ${brief.route.destination}`,
    `Primary: ${recommendation.menu.title}`,
    ...brief.dietary.map((diet) => `Dietary: ${diet}`),
    ...brief.allergies.map((allergy) => `Allergy: ${allergy.toUpperCase()}`),
  ]

  const qualityChecks = [
    'Photo QA of every labeled package before dispatch',
    'Temperature log attached to handoff sheet',
    'Crew reheating and plating notes printed',
    'Substitutions approved by client concierge',
  ]

  if (brief.allergies.length || brief.dietary.includes('no shellfish')) {
    qualityChecks.unshift('Allergen separation confirmed by chef and packing lead')
  }

  return {
    orderId: `DL-${brief.id.toUpperCase()}`,
    status,
    teams: ['Concierge', 'Chef', 'Procurement', 'Packing', 'Logistics'],
    riskFlags: unique([...recommendation.warnings, ...missingBriefFields(brief)]),
    procurement: recommendation.menu.procurement,
    packagingLabels: labels,
    qualityChecks,
    crewInstructions: buildCrewInstructions(brief, recommendation),
    timeline: tasks,
  }
}

function buildTimeline(
  brief: EventBrief,
  recommendation: Recommendation,
  status: OrderStatus,
  now: string,
): OpsTask[] {
  const delivery = new Date(brief.deliveryDate)
  const task = (id: string, team: string, label: string, hoursBefore: number): OpsTask => ({
    id,
    team,
    label,
    due: new Date(delivery.getTime() - hoursBefore * 60 * 60 * 1000).toISOString(),
    status:
      status === 'Draft'
        ? 'Pending'
        : recommendation.warnings.some((warning) => warning.toLowerCase().includes('lead time'))
          ? 'Blocked'
          : 'Ready',
  })

  const timeline = [
    task('client-approval', 'Concierge', 'Secure approval and deposit', 72),
    task('menu-lock', 'Chef', 'Lock menu and substitutions', 48),
    task('procurement', 'Procurement', 'Source priority ingredients', 36),
    task('allergen-review', 'Packing', 'Run allergen and label review', 18),
    task('packout', 'Packing', `Pack ${recommendation.menu.packaging}`, 6),
    task('handoff', 'Logistics', `Deliver to ${brief.route.handoffPoint}`, 2),
  ]

  if (brief.serviceType === 'Private Jet') {
    timeline.splice(
      4,
      0,
      task('galley-card', 'Concierge', 'Finalize FBO, tail number, and galley card', 8),
    )
  }

  if (brief.serviceType === 'Cruise Charter') {
    timeline.splice(
      3,
      0,
      task('manifest', 'Operations', 'Freeze load-in manifest and dietary counts', 24),
    )
  }

  if (brief.serviceType === 'Superyacht') {
    timeline.splice(
      4,
      0,
      task('steward-sheet', 'Concierge', 'Send steward finishing sheet', 12),
    )
  }

  const nowMs = new Date(now).getTime()
  return timeline.map((item) => ({
    ...item,
    status: new Date(item.due).getTime() < nowMs ? 'Blocked' : item.status,
  }))
}

function buildCrewInstructions(brief: EventBrief, recommendation: Recommendation): string[] {
  const instructions = [
    `Serve ${recommendation.menu.title} during ${brief.serviceWindow.toLowerCase()}.`,
    `Keep packaging sequence intact: ${recommendation.menu.packaging}.`,
    `Beverage program: ${recommendation.menu.beveragePairing}.`,
  ]

  if (brief.serviceType === 'Private Jet') {
    instructions.push('Avoid high-aroma reheating until after cruising altitude.')
  }

  if (brief.allergies.length) {
    instructions.push(`Do not cross-load allergy packs: ${brief.allergies.join(', ')}.`)
  }

  return instructions
}

function buildQuestions(brief: EventBrief, recommendation: Recommendation): string[] {
  const questions = missingBriefFields(brief)
  if (brief.serviceType === 'Private Jet' && !brief.route.handoffPoint.toLowerCase().includes('tail')) {
    questions.push('Tail number still needed for FBO release')
  }
  if (recommendation.substitutions.length) {
    questions.push('Approve recommended dietary substitutions')
  }
  if (brief.allergies.length) {
    questions.push('Confirm allergy severity and cross-contact tolerance')
  }
  return unique(questions).slice(0, 5)
}

function missingBriefFields(brief: EventBrief): string[] {
  const missing: string[] = []
  if (!brief.clientName.trim()) missing.push('Client name missing')
  if (!brief.route.handoffPoint.trim()) missing.push('Handoff point missing')
  if (!brief.beveragePreference.trim()) missing.push('Beverage preference missing')
  if (!brief.equipment.trim()) missing.push('Equipment profile missing')
  return missing
}

function hoursUntil(date: string, now: string): number {
  return (new Date(date).getTime() - new Date(now).getTime()) / 36e5
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function hasAllergenConflict(normalizedAllergens: string[], allergy: string): boolean {
  const normalizedAllergy = normalize(allergy)
  if (normalizedAllergy === 'shellfish') {
    return normalizedAllergens.includes('shellfish')
  }
  if (normalizedAllergy === 'fish') {
    return normalizedAllergens.includes('fish')
  }
  if (normalizedAllergy.includes('tree nut')) {
    return normalizedAllergens.some((allergen) => allergen.includes('tree nut'))
  }
  if (normalizedAllergy.includes('peanut')) {
    return normalizedAllergens.some((allergen) => allergen.includes('peanut'))
  }
  if (normalizedAllergy === 'nut') {
    return normalizedAllergens.some(
      (allergen) => allergen.includes('nut') || allergen.includes('peanut'),
    )
  }
  return normalizedAllergens.some((allergen) => allergen === normalizedAllergy)
}

function unique<T>(items: T[]): T[] {
  return Array.from(new Set(items))
}
