import { describe, expect, it } from 'vitest'
import { buildConciergePlan, draftBriefFromText } from './concierge'
import { mockBriefs } from './scenarios'

const now = '2026-07-16T13:00:00-04:00'

describe('DreamLab catering concierge', () => {
  it('recommends a shellfish-free private jet anniversary plan', () => {
    const plan = buildConciergePlan(mockBriefs[0], { now })

    expect(plan.recommendations[0].menu.id).toBe('skyline-anniversary')
    expect(plan.recommendations[0].warnings.join(' ')).not.toMatch(/shellfish/i)
    expect(plan.opsPacket.qualityChecks[0]).toMatch(/Allergen separation/i)
    expect(plan.proposal.estimate).toBeGreaterThan(5000)
  })

  it('selects scalable cruise catering for a 120 guest wellness charter', () => {
    const plan = buildConciergePlan(mockBriefs[1], { now })

    expect(plan.recommendations[0].menu.id).toBe('mediterranean-charter-banquet')
    expect(plan.recommendations[0].menu.maxGuests).toBeGreaterThanOrEqual(120)
    expect(plan.opsPacket.timeline.some((task) => task.id === 'manifest')).toBe(true)
    expect(plan.opsPacket.riskFlags.join(' ')).not.toMatch(/Capacity limit/i)
  })

  it('keeps family office overnight flights nut-free and child-friendly', () => {
    const plan = buildConciergePlan(mockBriefs[2], { now })

    expect(plan.recommendations[0].menu.id).toBe('family-office-flight')
    expect(plan.recommendations[0].menu.dietFriendly).toContain('nut-free')
    expect(plan.recommendations[0].menu.dietFriendly).toContain('kid-friendly')
    expect(plan.opsPacket.crewInstructions.join(' ')).toMatch(/Do not cross-load allergy packs/i)
  })

  it('flags lead-time risk for a last-minute superyacht request', () => {
    const plan = buildConciergePlan(mockBriefs[3], { now })

    expect(plan.recommendations[0].menu.serviceTypes).toContain('Superyacht')
    expect(plan.opsPacket.riskFlags.join(' ')).toMatch(/Lead time short/i)
    expect(plan.opsPacket.timeline.some((task) => task.status === 'Blocked')).toBe(true)
  })

  it('parses natural language event briefs into structured fields', () => {
    const parsed = draftBriefFromText(
      '8 passengers from Miami to Bermuda for an anniversary dinner. One pescatarian guest, no shellfish, champagne and Japanese French tasting.',
      mockBriefs[0],
    )

    expect(parsed.guests).toBe(8)
    expect(parsed.route.origin).toBe('Miami')
    expect(parsed.route.destination).toBe('Bermuda')
    expect(parsed.mealPeriods).toContain('Dinner')
    expect(parsed.mealPeriods).toContain('Beverage')
    expect(parsed.dietary).toContain('pescatarian')
    expect(parsed.allergies).toContain('shellfish')
    expect(parsed.preferredCuisines).toEqual(expect.arrayContaining(['French', 'Japanese']))
  })
})
