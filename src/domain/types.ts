export type ServiceType =
  | 'Private Jet'
  | 'Superyacht'
  | 'Cruise Charter'
  | 'Villa Event'

export type MealPeriod =
  | 'Breakfast'
  | 'Lunch'
  | 'Dinner'
  | 'Canapes'
  | 'Dessert'
  | 'Beverage'

export type BudgetTier = 'Premium' | 'Ultra' | 'Icon'

export type DietaryNeed =
  | 'vegetarian'
  | 'vegan'
  | 'pescatarian'
  | 'gluten-free'
  | 'dairy-free'
  | 'nut-free'
  | 'kosher-style'
  | 'halal-friendly'
  | 'low-sodium'
  | 'kid-friendly'
  | 'no shellfish'

export type OrderStatus = 'Draft' | 'Proposed' | 'Approved'

export interface RouteDetails {
  origin: string
  destination: string
  handoffPoint: string
}

export interface EventBrief {
  id: string
  clientName: string
  requesterRole: string
  serviceType: ServiceType
  guests: number
  deliveryDate: string
  serviceWindow: string
  route: RouteDetails
  occasion: string
  budgetTier: BudgetTier
  preferredCuisines: string[]
  mealPeriods: MealPeriod[]
  dietary: DietaryNeed[]
  allergies: string[]
  dislikes: string[]
  beveragePreference: string
  equipment: string
  notes: string
}

export interface ChefProfile {
  id: string
  name: string
  title: string
  cuisines: string[]
  strengths: string[]
  serviceTypes: ServiceType[]
  dietCoverage: DietaryNeed[]
  maxGuests: number
  leadTimeHours: number
  homeBases: string[]
  priceTier: BudgetTier
}

export interface MenuOption {
  id: string
  chefId: string
  title: string
  summary: string
  serviceTypes: ServiceType[]
  mealPeriods: MealPeriod[]
  cuisines: string[]
  tags: string[]
  courses: string[]
  dietFriendly: DietaryNeed[]
  allergens: string[]
  maxGuests: number
  prepTimeHours: number
  basePricePerGuest: number
  priceTier: BudgetTier
  packaging: string
  beveragePairing: string
  addOns: string[]
  procurement: string[]
}

export interface Recommendation {
  menu: MenuOption
  chef: ChefProfile
  score: number
  reasons: string[]
  warnings: string[]
  substitutions: string[]
  estimate: number
}

export interface Proposal {
  headline: string
  clientSummary: string
  inclusions: string[]
  estimate: number
  deposit: number
  validUntil: string
  nextActions: string[]
}

export interface OpsTask {
  id: string
  team: string
  label: string
  due: string
  status: 'Pending' | 'Ready' | 'Blocked'
}

export interface OpsPacket {
  orderId: string
  status: OrderStatus
  teams: string[]
  riskFlags: string[]
  procurement: string[]
  packagingLabels: string[]
  qualityChecks: string[]
  crewInstructions: string[]
  timeline: OpsTask[]
}

export interface ConciergePlan {
  brief: EventBrief
  recommendations: Recommendation[]
  proposal: Proposal
  opsPacket: OpsPacket
  questions: string[]
}
