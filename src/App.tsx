import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle,
  ChefHat,
  ClipboardList,
  Clock,
  DollarSign,
  Package,
  Plane,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Ship,
  SlidersHorizontal,
  Sparkles,
  Users,
  Utensils,
} from 'lucide-react'
import './App.css'
import {
  budgetTierOptions,
  chefs,
  dietaryOptions,
  mealPeriodOptions,
  menus,
  serviceTypeOptions,
} from './domain/catalog'
import { buildConciergePlan, draftBriefFromText } from './domain/concierge'
import { mockBriefs } from './domain/scenarios'
import type {
  BudgetTier,
  DietaryNeed,
  EventBrief,
  MealPeriod,
  OrderStatus,
  Recommendation,
  ServiceType,
} from './domain/types'

type View = 'concierge' | 'proposal' | 'operations' | 'atlas'

const viewLabels: Array<{ id: View; label: string }> = [
  { id: 'concierge', label: 'Concierge' },
  { id: 'proposal', label: 'Proposal' },
  { id: 'operations', label: 'Operations' },
  { id: 'atlas', label: 'Menu Atlas' },
]

function App() {
  const [brief, setBrief] = useState<EventBrief>(mockBriefs[0])
  const [draftText, setDraftText] = useState(mockBriefs[0].notes)
  const [activeView, setActiveView] = useState<View>('concierge')
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('Proposed')
  const [checkedTasks, setCheckedTasks] = useState<string[]>([])
  const [menuQuery, setMenuQuery] = useState('')
  const [expandedMenuId, setExpandedMenuId] = useState<string | null>(null)

  const plan = useMemo(
    () => buildConciergePlan(brief, { status: orderStatus }),
    [brief, orderStatus],
  )
  const primary = plan.recommendations[0]

  function loadScenario(id: string) {
    const nextBrief = mockBriefs.find((scenario) => scenario.id === id) ?? mockBriefs[0]
    setBrief(nextBrief)
    setDraftText(nextBrief.notes)
    setOrderStatus('Proposed')
    setCheckedTasks([])
    setExpandedMenuId(null)
  }

  function applyDraft() {
    const nextBrief = draftBriefFromText(draftText, brief)
    const nextPlan = buildConciergePlan(nextBrief, { status: 'Proposed' })
    setBrief(nextBrief)
    setOrderStatus('Proposed')
    setCheckedTasks([])
    setExpandedMenuId(nextPlan.recommendations[0]?.menu.id ?? null)
  }

  function updateBrief<K extends keyof EventBrief>(key: K, value: EventBrief[K]) {
    setExpandedMenuId(null)
    setBrief((current) => ({ ...current, [key]: value }))
  }

  function updateRoute(key: keyof EventBrief['route'], value: string) {
    setExpandedMenuId(null)
    setBrief((current) => ({
      ...current,
      route: { ...current.route, [key]: value },
    }))
  }

  function toggleDietary(value: DietaryNeed) {
    setExpandedMenuId(null)
    setBrief((current) => ({
      ...current,
      dietary: current.dietary.includes(value)
        ? current.dietary.filter((item) => item !== value)
        : [...current.dietary, value],
    }))
  }

  function toggleMeal(value: MealPeriod) {
    setExpandedMenuId(null)
    setBrief((current) => ({
      ...current,
      mealPeriods: current.mealPeriods.includes(value)
        ? current.mealPeriods.filter((item) => item !== value)
        : [...current.mealPeriods, value],
    }))
  }

  function toggleTask(id: string) {
    setCheckedTasks((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  const approvedCount = checkedTasks.length
  const taskCount = plan.opsPacket.timeline.length

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <span className="brand-mark">dl</span>
          <div>
            <h1>DreamLab Catering OS</h1>
            <p>{primary.menu.title}</p>
          </div>
        </div>

        <div className="topbar-actions">
          <label className="select-field">
            <span>Case</span>
            <select value={brief.id} onChange={(event) => loadScenario(event.target.value)}>
              {mockBriefs.map((scenario) => (
                <option key={scenario.id} value={scenario.id}>
                  {scenario.clientName}
                </option>
              ))}
            </select>
          </label>

          <span
            aria-live="polite"
            className={`status-pill status-${orderStatus.toLowerCase()}`}
          >
            {orderStatus}
          </span>
        </div>
      </header>

      <section className="metrics-band" aria-label="Order snapshot">
        <Metric icon={<Users />} label="Guests" value={brief.guests.toString()} />
        <Metric icon={brief.serviceType === 'Private Jet' ? <Plane /> : <Ship />} label="Service" value={brief.serviceType} />
        <Metric icon={<DollarSign />} label="Estimate" value={formatCurrency(primary.estimate)} />
        <Metric icon={<Clock />} label="Lead" value={formatLeadTime(brief.deliveryDate)} />
      </section>

      <nav className="tabs" aria-label="Workspace">
        {viewLabels.map((view) => (
          <button
            key={view.id}
            type="button"
            className={activeView === view.id ? 'is-active' : ''}
            aria-pressed={activeView === view.id}
            onClick={() => setActiveView(view.id)}
          >
            {view.id === 'concierge' && <Sparkles />}
            {view.id === 'proposal' && <ClipboardList />}
            {view.id === 'operations' && <Package />}
            {view.id === 'atlas' && <BookOpen />}
            {view.label}
          </button>
        ))}
      </nav>

      {activeView === 'concierge' && (
        <section className="workspace concierge-grid">
          <aside className="brief-panel">
            <div className="section-heading">
              <SlidersHorizontal />
              <h2>Brief</h2>
            </div>

            <label className="text-area-field">
              <span>Client Brief</span>
              <textarea
                value={draftText}
                onChange={(event) => {
                  setDraftText(event.target.value)
                  setExpandedMenuId(null)
                }}
                rows={7}
              />
            </label>

            <button className="primary-action" type="button" onClick={applyDraft}>
              <Sparkles />
              Generate Full Menu
            </button>

            <div className="form-grid">
              <TextField
                label="Client"
                value={brief.clientName}
                onChange={(value) => updateBrief('clientName', value)}
              />
              <TextField
                label="Requester"
                value={brief.requesterRole}
                onChange={(value) => updateBrief('requesterRole', value)}
              />
              <SelectField
                label="Service"
                value={brief.serviceType}
                options={serviceTypeOptions}
                onChange={(value) => updateBrief('serviceType', value as ServiceType)}
              />
              <NumberField
                label="Guests"
                value={brief.guests}
                onChange={(value) => updateBrief('guests', value)}
              />
              <TextField
                label="Origin"
                value={brief.route.origin}
                onChange={(value) => updateRoute('origin', value)}
              />
              <TextField
                label="Destination"
                value={brief.route.destination}
                onChange={(value) => updateRoute('destination', value)}
              />
              <TextField
                label="Window"
                value={brief.serviceWindow}
                onChange={(value) => updateBrief('serviceWindow', value)}
              />
              <TextField
                label="Handoff"
                value={brief.route.handoffPoint}
                onChange={(value) => updateRoute('handoffPoint', value)}
              />
              <TextField
                label="Occasion"
                value={brief.occasion}
                onChange={(value) => updateBrief('occasion', value)}
              />
              <SelectField
                label="Budget"
                value={brief.budgetTier}
                options={budgetTierOptions}
                onChange={(value) => updateBrief('budgetTier', value as BudgetTier)}
              />
            </div>

            <ControlSet label="Meals">
              {mealPeriodOptions.map((period) => (
                <Chip
                  key={period}
                  active={brief.mealPeriods.includes(period)}
                  onClick={() => toggleMeal(period)}
                >
                  {period}
                </Chip>
              ))}
            </ControlSet>

            <ControlSet label="Dietary">
              {dietaryOptions.map((diet) => (
                <Chip
                  key={diet}
                  active={brief.dietary.includes(diet)}
                  onClick={() => toggleDietary(diet)}
                >
                  {diet}
                </Chip>
              ))}
            </ControlSet>
          </aside>

          <section className="recommendation-panel">
            <div className="section-heading">
              <ChefHat />
              <h2>Recommendations</h2>
            </div>

            <div className="recommendation-stack">
              {plan.recommendations.slice(0, 4).map((recommendation, index) => (
                <article
                  className={`menu-card ${index === 0 ? 'is-primary' : ''} ${
                    expandedMenuId === recommendation.menu.id ? 'is-expanded' : ''
                  }`}
                  key={recommendation.menu.id}
                >
                  <div className="menu-card-top">
                    <div>
                      <span className="eyebrow">Score {recommendation.score}</span>
                      <h3>{recommendation.menu.title}</h3>
                      <p>{recommendation.menu.summary}</p>
                    </div>
                    <span className="chef-badge">{recommendation.chef.name}</span>
                  </div>

                  <div className="tag-row">
                    {recommendation.menu.tags.slice(0, 5).map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>

                  <div className="recommendation-actions">
                    <button
                      aria-expanded={expandedMenuId === recommendation.menu.id}
                      className="secondary-action compact-action"
                      type="button"
                      onClick={() =>
                        setExpandedMenuId((current) =>
                          current === recommendation.menu.id ? null : recommendation.menu.id,
                        )
                      }
                    >
                      <Utensils />
                      {expandedMenuId === recommendation.menu.id ? 'Hide Menu' : 'View Menu'}
                    </button>
                    <span>{formatCurrency(recommendation.estimate)}</span>
                  </div>

                  <div className="evidence-grid">
                    <EvidenceList title="Why" items={recommendation.reasons} good />
                    <EvidenceList
                      title="Watch"
                      items={recommendation.warnings.length ? recommendation.warnings : ['No material risks']}
                    />
                    <EvidenceList
                      title="Adapt"
                      items={
                        recommendation.substitutions.length
                          ? recommendation.substitutions
                          : ['No substitutions needed']
                      }
                    />
                  </div>

                  {expandedMenuId === recommendation.menu.id && (
                    <FullMenuDetails
                      recommendation={recommendation}
                      onOpenProposal={() => setActiveView('proposal')}
                    />
                  )}
                </article>
              ))}
            </div>
          </section>
        </section>
      )}

      {activeView === 'proposal' && (
        <section className="workspace proposal-grid">
          <section className="proposal-sheet">
            <div className="section-heading">
              <ClipboardList />
              <h2>Proposal</h2>
            </div>
            <h3>{plan.proposal.headline}</h3>
            <p className="large-copy">{plan.proposal.clientSummary}</p>

            <dl className="quote-grid">
              <div>
                <dt>Estimate</dt>
                <dd>{formatCurrency(plan.proposal.estimate)}</dd>
              </div>
              <div>
                <dt>Deposit</dt>
                <dd>{formatCurrency(plan.proposal.deposit)}</dd>
              </div>
              <div>
                <dt>Valid Until</dt>
                <dd>{formatDate(plan.proposal.validUntil)}</dd>
              </div>
            </dl>

            <Checklist title="Inclusions" items={plan.proposal.inclusions} icon="check" />
            <Checklist title="Next Actions" items={plan.proposal.nextActions} icon="send" />

            <button
              className="primary-action approve-action"
              type="button"
              onClick={() => setOrderStatus('Approved')}
            >
              <CheckCircle />
              Approve Order
            </button>
          </section>

          <aside className="side-panel">
            <div className="section-heading">
              <ShieldCheck />
              <h2>Decision Guardrails</h2>
            </div>
            <Checklist title="Client Questions" items={plan.questions} icon="alert" />
            <Checklist
              title="Courses"
              items={primary.menu.courses}
              icon="utensils"
            />
          </aside>
        </section>
      )}

      {activeView === 'operations' && (
        <section className="workspace operations-grid">
          <section className="ops-board">
            <div className="section-heading">
              <Package />
              <h2>Ops Packet</h2>
            </div>

            <div className="ops-summary">
              <span>{plan.opsPacket.orderId}</span>
              <span>{approvedCount}/{taskCount} tasks checked</span>
              <span>{plan.opsPacket.status}</span>
            </div>

            <div className="timeline">
              {plan.opsPacket.timeline.map((task) => (
                <label className="task-row" key={task.id}>
                  <input
                    type="checkbox"
                    checked={checkedTasks.includes(task.id)}
                    onChange={() => toggleTask(task.id)}
                  />
                  <span className={`task-status status-${task.status.toLowerCase()}`}>
                    {task.status}
                  </span>
                  <span>
                    <strong>{task.team}</strong>
                    {task.label}
                  </span>
                  <time>{formatDate(task.due)}</time>
                </label>
              ))}
            </div>
          </section>

          <aside className="side-panel">
            <RiskList items={plan.opsPacket.riskFlags} />
            <Checklist title="Procurement" items={plan.opsPacket.procurement} icon="package" />
            <Checklist title="Labels" items={plan.opsPacket.packagingLabels} icon="check" />
            <Checklist title="Quality Checks" items={plan.opsPacket.qualityChecks} icon="shield" />
            <Checklist title="Crew Instructions" items={plan.opsPacket.crewInstructions} icon="send" />
          </aside>
        </section>
      )}

      {activeView === 'atlas' && (
        <section className="workspace atlas-view">
          <div className="search-bar">
            <Search />
            <input
              value={menuQuery}
              onChange={(event) => setMenuQuery(event.target.value)}
              placeholder="Search menus, chefs, dietary, cuisines"
            />
            <button type="button" onClick={() => setMenuQuery('')}>
              <RefreshCw />
              Reset
            </button>
          </div>

          <div className="atlas-grid">
            {filteredMenus(menuQuery).map((menu) => {
              const chef = chefs.find((candidate) => candidate.id === menu.chefId)
              return (
                <article className="menu-card atlas-card" key={menu.id}>
                  <div className="menu-card-top">
                    <div>
                      <span className="eyebrow">{chef?.name}</span>
                      <h3>{menu.title}</h3>
                      <p>{menu.summary}</p>
                    </div>
                    <span className="chef-badge">{formatCurrency(menu.basePricePerGuest)}/guest</span>
                  </div>
                  <div className="tag-row">
                    {[...menu.serviceTypes, ...menu.dietFriendly.slice(0, 4)].map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                  <p className="small-copy">{menu.packaging}</p>
                </article>
              )
            })}
          </div>
        </section>
      )}
    </main>
  )
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) {
  return (
    <div className="metric">
      {icon}
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="input-field">
      <span>{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label className="input-field">
      <span>{label}</span>
      <input
        min={1}
        type="number"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

function SelectField<T extends readonly string[]>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: T
  onChange: (value: T[number]) => void
}) {
  return (
    <label className="input-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as T[number])}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}

function ControlSet({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="control-set">
      <span>{label}</span>
      <div className="chip-row">{children}</div>
    </div>
  )
}

function Chip({
  active,
  children,
  onClick,
}: {
  active: boolean
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button
      aria-pressed={active}
      className={active ? 'chip is-active' : 'chip'}
      type="button"
      onClick={onClick}
    >
      {active && <Check />}
      {children}
    </button>
  )
}

function EvidenceList({
  title,
  items,
  good = false,
}: {
  title: string
  items: string[]
  good?: boolean
}) {
  return (
    <div className="evidence-list">
      <span>{title}</span>
      <ul>
        {items.map((item) => (
          <li key={item}>
            {good ? <CheckCircle /> : <AlertTriangle />}
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}

function FullMenuDetails({
  recommendation,
  onOpenProposal,
}: {
  recommendation: Recommendation
  onOpenProposal: () => void
}) {
  return (
    <section className="full-menu">
      <div className="full-menu-header">
        <div>
          <span className="eyebrow">Generated Full Menu</span>
          <h4>{recommendation.menu.title}</h4>
        </div>
        <span>{formatCurrency(recommendation.estimate)}</span>
      </div>

      <ol className="course-list">
        {recommendation.menu.courses.map((course) => (
          <li key={course}>{course}</li>
        ))}
      </ol>

      <div className="menu-detail-grid">
        <DetailBlock
          title="Chef"
          items={[`${recommendation.chef.name}, ${recommendation.chef.title}`]}
        />
        <DetailBlock title="Packaging" items={[recommendation.menu.packaging]} />
        <DetailBlock title="Pairing" items={[recommendation.menu.beveragePairing]} />
        <DetailBlock title="Add-ons" items={recommendation.menu.addOns} />
        <DetailBlock
          title="Substitutions"
          items={
            recommendation.substitutions.length
              ? recommendation.substitutions
              : ['No substitutions needed']
          }
        />
        <DetailBlock title="Procurement" items={recommendation.menu.procurement.slice(0, 5)} />
      </div>

      <button className="secondary-action" type="button" onClick={onOpenProposal}>
        <ClipboardList />
        Open Proposal
      </button>
    </section>
  )
}

function DetailBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="detail-block">
      <h5>{title}</h5>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

function Checklist({
  title,
  items,
  icon,
}: {
  title: string
  items: string[]
  icon: 'check' | 'send' | 'alert' | 'utensils' | 'package' | 'shield'
}) {
  return (
    <section className="checklist">
      <h3>{title}</h3>
      <ul>
        {items.map((item) => (
          <li key={item}>
            {icon === 'check' && <CheckCircle />}
            {icon === 'send' && <Send />}
            {icon === 'alert' && <AlertTriangle />}
            {icon === 'utensils' && <Utensils />}
            {icon === 'package' && <Package />}
            {icon === 'shield' && <ShieldCheck />}
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function RiskList({ items }: { items: string[] }) {
  return (
    <section className="risk-list">
      <h3>Risks</h3>
      {items.length ? (
        <ul>
          {items.map((item) => (
            <li key={item}>
              <AlertTriangle />
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p>No active risk flags</p>
      )}
    </section>
  )
}

function filteredMenus(query: string) {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return menus
  return menus.filter((menu) => {
    const chef = chefs.find((candidate) => candidate.id === menu.chefId)
    return [menu.title, menu.summary, chef?.name, ...menu.tags, ...menu.cuisines, ...menu.dietFriendly]
      .join(' ')
      .toLowerCase()
      .includes(normalized)
  })
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function formatLeadTime(deliveryDate: string) {
  const hours = Math.max(0, (new Date(deliveryDate).getTime() - Date.now()) / 36e5)
  if (hours > 72) return `${Math.round(hours / 24)} days`
  return `${Math.round(hours)} hours`
}

export default App
