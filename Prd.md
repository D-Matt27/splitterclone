# Product Requirements Document (PRD)

## Product Name

**FuelFair – Trip Fuel Cost Splitter**

## Objective

A fast, no-login web tool to accurately calculate and fairly split trip fuel/energy costs with minimal effort and clear outcomes.

## Target Users (Priority)

1. Families
2. Friends
3. Colleagues
4. Any group travel

## Core Problem

Users don’t want to do fuel/mileage math or explain breakdowns. They want one clear payable amount per person, instantly, with optional transparency.

## Core Use Case

Enter trip details → calculate → see per-person amount → copy and share.

---

## Functional Requirements

### Inputs (Required)

* Distance (km)
* Number of people
* Mileage (km/l) **or** EV efficiency (km/kWh)
* Unit price (₹/l or ₹/kWh)

### Fuel / Energy Types

* Petrol
* Diesel
* EV

**Petrol/Diesel**

* Auto-detect location
* Auto-fill ₹/liter (editable)

**EV**

* User enters ₹/kWh
* User enters km/kWh

### Split Rules

* Toggle: Include / Exclude owner (no explanation shown)
* Eligible people = total people (minus owner if excluded)

### Rounding (Dropdown)

* Exact (2 decimals) **default**
* Round to nearest ₹1
* Round up
* Round down

### Calculation Logic

**Petrol/Diesel**

* Fuel used = Distance ÷ Mileage
* Total cost = Fuel used × ₹/liter

**EV**

* Energy used = Distance ÷ (km/kWh)
* Total cost = Energy used × ₹/kWh

**Split**

* Per-person cost = Total cost ÷ Eligible people

### Results Display

* Default view: **Only final per-person amount**
* Breakdown hidden behind “View details”

### Recalculation Behavior

* Auto-recalculate on any input change
* Subtle indicator shows result is updated

### Copy Summary

* “Copy Summary” lets user choose:

  * Short summary
  * Detailed summary

### Inline Instructions

Displayed below inputs:

1. Enter trip details
2. Set split rules
3. Calculate & copy

---

## Non-Functional Requirements

* Client-side only
* Instant calculations
* Mobile-first, responsive
* No login
* No saved data

## UX Guidelines

* Minimal UI
* Clear hierarchy
* One primary CTA: **Calculate**
* Highlight final payable amount

## Out of Scope (V1)

* Accounts or history
* Multi-currency
* Payments
* Toll/parking splitting

## Success Metrics

* <10 seconds to result
* High usage of copy summary
* Repeat use

## Assumptions

* Users agree on mileage/efficiency
* Fuel/energy prices are trusted

## Future Enhancements

* Toll & parking costs
* Saved trips
* Shareable links
* PWA