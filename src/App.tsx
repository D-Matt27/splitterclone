import { useEffect, useMemo, useState } from 'react'
import './App.css'

type FuelType = 'petrol' | 'diesel' | 'ev'
type RoundingMode = 'exact' | 'nearest' | 'up' | 'down'
type SummaryMode = 'short' | 'detailed'

type FuelPrices = {
  petrol: number
  diesel: number
}

const DEFAULT_PRICES: FuelPrices = {
  petrol: 107.4,
  diesel: 96.28,
}

const formatMoney = (value: number) => value.toFixed(2)

const roundValue = (value: number, mode: RoundingMode) => {
  if (!Number.isFinite(value)) return 0
  switch (mode) {
    case 'nearest':
      return Math.round(value)
    case 'up':
      return Math.ceil(value)
    case 'down':
      return Math.floor(value)
    default:
      return Number(value.toFixed(2))
  }
}

const clampPeople = (value: number) => {
  if (!Number.isFinite(value)) return 1
  return Math.max(1, Math.floor(value))
}

function App() {
  const [fuelType, setFuelType] = useState<FuelType>('petrol')
  const [distanceKm, setDistanceKm] = useState(120)
  const [people, setPeople] = useState(3)
  const [mileage, setMileage] = useState(40)
  const [pricePerUnit, setPricePerUnit] = useState(DEFAULT_PRICES.petrol)
  const [includeOwner, setIncludeOwner] = useState(true)
  const [roundingMode, setRoundingMode] = useState<RoundingMode>('exact')
  const [showDetails, setShowDetails] = useState(false)
  const [locationText, setLocationText] = useState('Using India regional average pricing')
  const [updatedAt, setUpdatedAt] = useState(new Date())
  const [isFresh, setIsFresh] = useState(false)
  const [toast, setToast] = useState('')
  const [calcTick, setCalcTick] = useState(0)

  useEffect(() => {
    if (!navigator.geolocation) {
      return
    }

    let cancelled = false
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const { latitude, longitude } = coords
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=jsonv2`,
          )
          const data = await response.json()
          if (cancelled) return

          const city = data?.address?.city || data?.address?.town || data?.address?.village || data?.address?.county
          const state = data?.address?.state
          if (city && state) {
            setLocationText(`Using ${city}, ${state} estimate`)
          }
        } catch {
          // Keep fallback text when reverse geocoding is unavailable.
        }
      },
      () => {
        // Keep fallback text when geolocation is blocked.
      },
      { timeout: 3500 },
    )

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (fuelType === 'petrol') setPricePerUnit(DEFAULT_PRICES.petrol)
    if (fuelType === 'diesel') setPricePerUnit(DEFAULT_PRICES.diesel)
  }, [fuelType])

  useEffect(() => {
    setUpdatedAt(new Date())
    setIsFresh(true)
    const timer = window.setTimeout(() => setIsFresh(false), 900)
    return () => window.clearTimeout(timer)
  }, [fuelType, distanceKm, people, mileage, pricePerUnit, includeOwner, roundingMode, calcTick])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 1500)
    return () => window.clearTimeout(timer)
  }, [toast])

  const results = useMemo(() => {
    const safeDistance = Math.max(0, distanceKm)
    const safeEfficiency = Math.max(0.0001, mileage)
    const safePrice = Math.max(0, pricePerUnit)
    const headcount = clampPeople(people)

    const unitsUsed = safeDistance / safeEfficiency
    const totalCost = unitsUsed * safePrice

    const eligiblePeople = includeOwner ? headcount : Math.max(1, headcount - 1)
    const perPerson = roundValue(totalCost / eligiblePeople, roundingMode)

    return {
      unitsUsed,
      totalCost,
      eligiblePeople,
      perPerson,
      headcount,
    }
  }, [distanceKm, mileage, pricePerUnit, people, includeOwner, roundingMode])

  const copySummary = async (mode: SummaryMode) => {
    const unitName = fuelType === 'ev' ? 'kWh' : 'L'
    const efficiencyLabel = fuelType === 'ev' ? 'Efficiency (km/kWh)' : 'Mileage (km/L)'
    const priceLabel = fuelType === 'ev' ? 'Price per kWh' : 'Price per liter'

    const shortText = [
      `Trip split (${fuelType.toUpperCase()}): INR ${formatMoney(results.perPerson)} per person`,
      `Total INR ${formatMoney(results.totalCost)} for ${results.eligiblePeople} people`,
    ].join(' | ')

    const detailedText = [
      'FuelFair - Trip Fuel Cost Splitter',
      `Fuel type: ${fuelType.toUpperCase()}`,
      `Distance: ${distanceKm} km`,
      `${efficiencyLabel}: ${mileage}`,
      `${priceLabel}: INR ${formatMoney(pricePerUnit)}`,
      `${fuelType === 'ev' ? 'Energy used' : 'Fuel used'}: ${results.unitsUsed.toFixed(2)} ${unitName}`,
      `Total cost: INR ${formatMoney(results.totalCost)}`,
      `People in vehicle: ${results.headcount}`,
      `Owner included: ${includeOwner ? 'Yes' : 'No'}`,
      `Split among: ${results.eligiblePeople}`,
      `Rounding mode: ${roundingMode}`,
      `Each person pays: INR ${formatMoney(results.perPerson)}`,
    ].join('\n')

    const text = mode === 'short' ? shortText : detailedText
    try {
      await navigator.clipboard.writeText(text)
      setToast(mode === 'short' ? 'Short summary copied' : 'Detailed summary copied')
    } catch {
      setToast('Clipboard unavailable')
    }
  }

  const onCalculate = () => {
    setCalcTick((v) => v + 1)
  }

  const onReset = () => {
    setFuelType('petrol')
    setDistanceKm(120)
    setPeople(3)
    setMileage(40)
    setPricePerUnit(DEFAULT_PRICES.petrol)
    setIncludeOwner(true)
    setRoundingMode('exact')
    setShowDetails(false)
    setCalcTick(0)
  }

  const unitHint = fuelType === 'ev' ? 'km/kWh' : 'km/L'
  const priceHint = fuelType === 'ev' ? 'Unit price (INR/kWh)' : 'Unit price (INR/L)'

  return (
    <main className="app-shell">
      <header className="top-brand">INR SPLITTER</header>

      <section className="layout-grid">
        <aside className="intro-panel">
          <h1>Trip Fuel Split Calculator</h1>
          <p className="tagline">Split fuel fairly</p>

          <div className="rule-rail" />

          <p className="mini-title">How it works</p>
          <ol className="steps">
            <li>
              <span>01</span>
              <div>
                <strong>Enter trip details</strong>
                <small>Distance, mileage, price and people</small>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>Set rules</strong>
                <small>Include owner or split without owner</small>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>Share cost</strong>
                <small>Copy the summary to your group chat</small>
              </div>
            </li>
          </ol>
        </aside>

        <section className="card" aria-live="polite">
          <p className="section-label">Trip details</p>

          <div className="fields two-col">
            <label>
              Distance (km)
              <input
                type="number"
                min="0"
                value={distanceKm}
                onChange={(e) => setDistanceKm(Number(e.target.value))}
              />
            </label>

            <label>
              {fuelType === 'ev' ? 'Efficiency (km/kWh)' : 'Mileage (km/L)'}
              <input type="number" min="0.1" value={mileage} onChange={(e) => setMileage(Number(e.target.value))} />
            </label>
          </div>

          <div className="fields two-col">
            <div>
              <p className="field-title">Fuel type and price</p>
              <div className="fuel-tabs" role="tablist" aria-label="Fuel type">
                <button
                  className={fuelType === 'petrol' ? 'active' : ''}
                  onClick={() => setFuelType('petrol')}
                  type="button"
                >
                  Petrol
                  <small>INR {DEFAULT_PRICES.petrol.toFixed(2)}</small>
                </button>
                <button
                  className={fuelType === 'diesel' ? 'active' : ''}
                  onClick={() => setFuelType('diesel')}
                  type="button"
                >
                  Diesel
                  <small>INR {DEFAULT_PRICES.diesel.toFixed(2)}</small>
                </button>
                <button className={fuelType === 'ev' ? 'active' : ''} onClick={() => setFuelType('ev')} type="button">
                  EV
                  <small>Custom</small>
                </button>
              </div>
              <p className="location-note">
                {locationText} <span>{updatedAt.toLocaleTimeString()}</span>
              </p>
            </div>

            <div className="fields">
              <label>
                {priceHint}
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={pricePerUnit}
                  onChange={(e) => setPricePerUnit(Number(e.target.value))}
                />
              </label>

              <label>
                People in vehicle
                <input type="number" min="1" value={people} onChange={(e) => setPeople(Number(e.target.value))} />
              </label>
            </div>
          </div>

          <div className="fields two-col config-row">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={includeOwner}
                onChange={(e) => setIncludeOwner(e.target.checked)}
              />
              Include owner
            </label>

            <label>
              Rounding
              <select value={roundingMode} onChange={(e) => setRoundingMode(e.target.value as RoundingMode)}>
                <option value="exact">Exact (2 decimals)</option>
                <option value="nearest">Round to nearest INR 1</option>
                <option value="up">Round up</option>
                <option value="down">Round down</option>
              </select>
            </label>
          </div>

          <button className="primary-btn" type="button" onClick={onCalculate}>
            Calculate split
          </button>

          <button className="reset-btn" onClick={onReset} type="button">
            Reset
          </button>

          <div className="result-head">
            <div>
              <p>Total {fuelType === 'ev' ? 'energy' : 'fuel'} cost</p>
              <strong>INR {formatMoney(results.totalCost)}</strong>
            </div>
            <div className={isFresh ? 'pulse' : ''}>
              <p>Each person pays</p>
              <strong className="highlight">INR {formatMoney(results.perPerson)}</strong>
            </div>
          </div>

          <p className="updated-note">Updated {updatedAt.toLocaleTimeString()}</p>

          <button className="detail-toggle" onClick={() => setShowDetails((v) => !v)} type="button">
            {showDetails ? 'Hide details' : 'View details'}
          </button>

          {showDetails && (
            <div className="details-box">
              <p>
                Distance: {distanceKm} km | {fuelType === 'ev' ? 'Efficiency' : 'Mileage'}: {mileage} {unitHint}
              </p>
              <p>
                Unit price: INR {formatMoney(pricePerUnit)} | Eligible people: {results.eligiblePeople}
              </p>
              <p>
                {fuelType === 'ev' ? 'Energy used' : 'Fuel used'}: {results.unitsUsed.toFixed(2)}{' '}
                {fuelType === 'ev' ? 'kWh' : 'L'}
              </p>
              <p className="muted">
                {results.eligiblePeople} people splitting ({includeOwner ? 'owner included' : 'owner excluded'})
              </p>
            </div>
          )}

          <div className="copy-row">
            <button onClick={() => copySummary('short')} type="button">
              Copy summary (short)
            </button>
            <button onClick={() => copySummary('detailed')} type="button">
              Copy summary (detailed)
            </button>
          </div>

          {toast && <p className="toast">{toast}</p>}
        </section>
      </section>
    </main>
  )
}

export default App
