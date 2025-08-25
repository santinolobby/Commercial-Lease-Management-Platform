;; Commercial Lease Platform - Expense Allocation Contract
;; Handles operating expense allocation and reconciliation

;; Constants
(define-constant CONTRACT-OWNER tx-sender)
(define-constant ERR-NOT-AUTHORIZED (err u400))
(define-constant ERR-INVALID-INPUT (err u401))
(define-constant ERR-NOT-FOUND (err u402))
(define-constant ERR-ALREADY-EXISTS (err u403))
(define-constant ERR-INVALID-PERIOD (err u404))

;; Data Variables
(define-data-var next-expense-category-id uint u1)
(define-data-var next-expense-entry-id uint u1)
(define-data-var next-allocation-id uint u1)

;; Data Maps
(define-map expense-categories
  { category-id: uint }
  {
    name: (string-ascii 50),
    description: (string-ascii 200),
    allocation-method: (string-ascii 20),
    active: bool,
    created-by: principal,
    created-at: uint
  }
)

(define-map expense-entries
  { entry-id: uint }
  {
    category-id: uint,
    property-id: uint,
    amount: uint,
    expense-date: uint,
    description: (string-ascii 200),
    vendor: (string-ascii 100),
    recorded-by: principal,
    recorded-at: uint,
    reconciled: bool
  }
)

(define-map tenant-allocations
  { allocation-id: uint }
  {
    property-id: uint,
    tenant: principal,
    lease-id: uint,
    period-year: uint,
    period-month: uint,
    total-allocated: uint,
    total-paid: uint,
    pro-rata-share: uint,
    square-footage: uint,
    calculated-at: uint
  }
)

(define-map expense-reconciliation
  { property-id: uint, period-year: uint }
  {
    total-expenses: uint,
    total-allocated: uint,
    total-collected: uint,
    reconciliation-amount: uint,
    reconciled-at: uint,
    reconciled-by: principal
  }
)

(define-map property-totals
  { property-id: uint }
  {
    total-square-footage: uint,
    active-tenants: uint,
    last-updated: uint
  }
)

;; Authorization check
(define-private (is-authorized (user principal))
  (or (is-eq user CONTRACT-OWNER) (is-eq user tx-sender))
)

;; Create expense category
(define-public (create-expense-category (name (string-ascii 50)) (description (string-ascii 200)) (allocation-method (string-ascii 20)))
  (let ((category-id (var-get next-expense-category-id)))
    (asserts! (> (len name) u0) ERR-INVALID-INPUT)
    (asserts! (> (len allocation-method) u0) ERR-INVALID-INPUT)

    (map-set expense-categories
      { category-id: category-id }
      {
        name: name,
        description: description,
        allocation-method: allocation-method,
        active: true,
        created-by: tx-sender,
        created-at: block-height
      }
    )

    (var-set next-expense-category-id (+ category-id u1))
    (ok category-id)
  )
)

;; Record expense entry
(define-public (record-expense (category-id uint) (property-id uint) (amount uint) (expense-date uint) (description (string-ascii 200)) (vendor (string-ascii 100)))
  (let ((entry-id (var-get next-expense-entry-id)))
    (asserts! (is-some (map-get? expense-categories { category-id: category-id })) ERR-NOT-FOUND)
    (asserts! (> amount u0) ERR-INVALID-INPUT)
    (asserts! (> property-id u0) ERR-INVALID-INPUT)
    (asserts! (<= expense-date block-height) ERR-INVALID-INPUT)

    (map-set expense-entries
      { entry-id: entry-id }
      {
        category-id: category-id,
        property-id: property-id,
        amount: amount,
        expense-date: expense-date,
        description: description,
        vendor: vendor,
        recorded-by: tx-sender,
        recorded-at: block-height,
        reconciled: false
      }
    )

    (var-set next-expense-entry-id (+ entry-id u1))
    (ok entry-id)
  )
)

;; Update property totals
(define-public (update-property-totals (property-id uint) (total-square-footage uint) (active-tenants uint))
  (begin
    (asserts! (is-authorized tx-sender) ERR-NOT-AUTHORIZED)
    (asserts! (> total-square-footage u0) ERR-INVALID-INPUT)
    (asserts! (> active-tenants u0) ERR-INVALID-INPUT)

    (map-set property-totals
      { property-id: property-id }
      {
        total-square-footage: total-square-footage,
        active-tenants: active-tenants,
        last-updated: block-height
      }
    )
    (ok true)
  )
)

;; Calculate tenant allocation
(define-public (calculate-tenant-allocation (property-id uint) (tenant principal) (lease-id uint) (period-year uint) (period-month uint) (tenant-square-footage uint))
  (let (
    (allocation-id (var-get next-allocation-id))
    (property-data (unwrap! (map-get? property-totals { property-id: property-id }) ERR-NOT-FOUND))
    (total-sqft (get total-square-footage property-data))
    (pro-rata-share (if (> total-sqft u0) (/ (* tenant-square-footage u10000) total-sqft) u0))
  )
    (asserts! (> tenant-square-footage u0) ERR-INVALID-INPUT)
    (asserts! (> period-year u2020) ERR-INVALID-INPUT)
    (asserts! (and (>= period-month u1) (<= period-month u12)) ERR-INVALID-INPUT)

    ;; Calculate total expenses for the period
    (let ((total-expenses (get-period-expenses property-id period-year period-month)))
      (let ((allocated-amount (/ (* total-expenses pro-rata-share) u10000)))
        (map-set tenant-allocations
          { allocation-id: allocation-id }
          {
            property-id: property-id,
            tenant: tenant,
            lease-id: lease-id,
            period-year: period-year,
            period-month: period-month,
            total-allocated: allocated-amount,
            total-paid: u0,
            pro-rata-share: pro-rata-share,
            square-footage: tenant-square-footage,
            calculated-at: block-height
          }
        )

        (var-set next-allocation-id (+ allocation-id u1))
        (ok allocation-id)
      )
    )
  )
)

;; Record tenant payment
(define-public (record-tenant-payment (allocation-id uint) (payment-amount uint))
  (let ((allocation-data (unwrap! (map-get? tenant-allocations { allocation-id: allocation-id }) ERR-NOT-FOUND)))
    (asserts! (is-authorized tx-sender) ERR-NOT-AUTHORIZED)
    (asserts! (> payment-amount u0) ERR-INVALID-INPUT)
    (asserts! (<= (+ (get total-paid allocation-data) payment-amount) (get total-allocated allocation-data)) ERR-INVALID-INPUT)

    (map-set tenant-allocations
      { allocation-id: allocation-id }
      (merge allocation-data
        { total-paid: (+ (get total-paid allocation-data) payment-amount) }
      )
    )
    (ok true)
  )
)

;; Perform annual reconciliation
(define-public (perform-reconciliation (property-id uint) (period-year uint))
  (let (
    (total-expenses (get-annual-expenses property-id period-year))
    (total-allocated (get-annual-allocations property-id period-year))
    (total-collected (get-annual-collections property-id period-year))
    (reconciliation-amount (if (> total-expenses total-collected) (- total-expenses total-collected) (- total-collected total-expenses)))
  )
    (asserts! (is-authorized tx-sender) ERR-NOT-AUTHORIZED)
    (asserts! (> period-year u2020) ERR-INVALID-INPUT)

    (map-set expense-reconciliation
      { property-id: property-id, period-year: period-year }
      {
        total-expenses: total-expenses,
        total-allocated: total-allocated,
        total-collected: total-collected,
        reconciliation-amount: reconciliation-amount,
        reconciled-at: block-height,
        reconciled-by: tx-sender
      }
    )
    (ok reconciliation-amount)
  )
)

;; Helper function to get period expenses
(define-private (get-period-expenses (property-id uint) (year uint) (month uint))
  ;; This would iterate through expense entries for the period
  ;; Simplified implementation returns a placeholder
  u10000
)

;; Helper function to get annual expenses
(define-private (get-annual-expenses (property-id uint) (year uint))
  ;; This would sum all expenses for the year
  ;; Simplified implementation returns a placeholder
  u120000
)

;; Helper function to get annual allocations
(define-private (get-annual-allocations (property-id uint) (year uint))
  ;; This would sum all allocations for the year
  ;; Simplified implementation returns a placeholder
  u118000
)

;; Helper function to get annual collections
(define-private (get-annual-collections (property-id uint) (year uint))
  ;; This would sum all payments for the year
  ;; Simplified implementation returns a placeholder
  u115000
)

;; Read-only functions
(define-read-only (get-expense-category (category-id uint))
  (map-get? expense-categories { category-id: category-id })
)

(define-read-only (get-expense-entry (entry-id uint))
  (map-get? expense-entries { entry-id: entry-id })
)

(define-read-only (get-tenant-allocation (allocation-id uint))
  (map-get? tenant-allocations { allocation-id: allocation-id })
)

(define-read-only (get-reconciliation (property-id uint) (period-year uint))
  (map-get? expense-reconciliation { property-id: property-id, period-year: period-year })
)

(define-read-only (get-property-totals (property-id uint))
  (map-get? property-totals { property-id: property-id })
)

(define-read-only (calculate-pro-rata-share (property-id uint) (tenant-square-footage uint))
  (match (map-get? property-totals { property-id: property-id })
    property-data
    (let ((total-sqft (get total-square-footage property-data)))
      (if (> total-sqft u0)
        (ok (/ (* tenant-square-footage u10000) total-sqft))
        (err ERR-INVALID-INPUT)
      )
    )
    (err ERR-NOT-FOUND)
  )
)
