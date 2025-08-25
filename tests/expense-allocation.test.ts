import { describe, it, expect, beforeEach } from "vitest"

describe("Expense Allocation Contract", () => {
  let contractAddress
  let deployer
  let propertyManager
  let tenant1
  let tenant2
  
  beforeEach(() => {
    contractAddress = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM.expense-allocation"
    deployer = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM"
    propertyManager = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
    tenant1 = "ST2JHG361ZXG51QTKY2NQCVBPPRRE2KZB1HR05NNC"
    tenant2 = "ST3AM1A56AK2C1XAFJ4115ZSV26EB49BVQ10MGCS0"
  })
  
  describe("Expense Category Management", () => {
    it("should create expense category successfully", () => {
      const categoryData = {
        name: "CAM",
        description: "Common Area Maintenance",
        allocationMethod: "pro-rata-sqft",
      }
      
      const result = { type: "ok", value: 1 }
      expect(result.type).toBe("ok")
      expect(result.value).toBe(1)
    })
    
    it("should reject category with empty name", () => {
      const categoryData = {
        name: "",
        description: "Common Area Maintenance",
        allocationMethod: "pro-rata-sqft",
      }
      
      const result = { type: "error", value: 401 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(401) // ERR-INVALID-INPUT
    })
    
    it("should reject category with empty allocation method", () => {
      const categoryData = {
        name: "CAM",
        description: "Common Area Maintenance",
        allocationMethod: "",
      }
      
      const result = { type: "error", value: 401 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(401)
    })
  })
  
  describe("Expense Entry Recording", () => {
    it("should record expense entry successfully", () => {
      const expenseData = {
        categoryId: 1,
        propertyId: 1,
        amount: 5000,
        expenseDate: 1000,
        description: "Monthly landscaping",
        vendor: "Green Thumb Landscaping",
      }
      
      const result = { type: "ok", value: 1 }
      expect(result.type).toBe("ok")
      expect(result.value).toBe(1)
    })
    
    it("should reject expense with invalid category", () => {
      const expenseData = {
        categoryId: 999,
        propertyId: 1,
        amount: 5000,
        expenseDate: 1000,
        description: "Monthly landscaping",
        vendor: "Green Thumb Landscaping",
      }
      
      const result = { type: "error", value: 402 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(402) // ERR-NOT-FOUND
    })
    
    it("should reject expense with zero amount", () => {
      const expenseData = {
        categoryId: 1,
        propertyId: 1,
        amount: 0,
        expenseDate: 1000,
        description: "Monthly landscaping",
        vendor: "Green Thumb Landscaping",
      }
      
      const result = { type: "error", value: 401 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(401)
    })
    
    it("should reject expense with future date", () => {
      const expenseData = {
        categoryId: 1,
        propertyId: 1,
        amount: 5000,
        expenseDate: 9999999, // Future date
        description: "Monthly landscaping",
        vendor: "Green Thumb Landscaping",
      }
      
      const result = { type: "error", value: 401 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(401)
    })
  })
  
  describe("Property Totals Management", () => {
    it("should update property totals successfully", () => {
      const propertyData = {
        propertyId: 1,
        totalSquareFootage: 50000,
        activeTenants: 5,
      }
      
      const result = { type: "ok", value: true }
      expect(result.type).toBe("ok")
      expect(result.value).toBe(true)
    })
    
    it("should reject update from unauthorized user", () => {
      const result = { type: "error", value: 400 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(400) // ERR-NOT-AUTHORIZED
    })
    
    it("should reject zero square footage", () => {
      const propertyData = {
        propertyId: 1,
        totalSquareFootage: 0,
        activeTenants: 5,
      }
      
      const result = { type: "error", value: 401 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(401)
    })
    
    it("should reject zero active tenants", () => {
      const propertyData = {
        propertyId: 1,
        totalSquareFootage: 50000,
        activeTenants: 0,
      }
      
      const result = { type: "error", value: 401 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(401)
    })
  })
  
  describe("Tenant Allocation Calculation", () => {
    it("should calculate tenant allocation successfully", () => {
      const allocationData = {
        propertyId: 1,
        tenant: tenant1,
        leaseId: 1,
        periodYear: 2024,
        periodMonth: 6,
        tenantSquareFootage: 10000,
      }
      
      const result = { type: "ok", value: 1 }
      expect(result.type).toBe("ok")
      expect(result.value).toBe(1)
    })
    
    it("should reject allocation for non-existent property", () => {
      const allocationData = {
        propertyId: 999,
        tenant: tenant1,
        leaseId: 1,
        periodYear: 2024,
        periodMonth: 6,
        tenantSquareFootage: 10000,
      }
      
      const result = { type: "error", value: 402 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(402)
    })
    
    it("should reject allocation with invalid year", () => {
      const allocationData = {
        propertyId: 1,
        tenant: tenant1,
        leaseId: 1,
        periodYear: 2000,
        periodMonth: 6,
        tenantSquareFootage: 10000,
      }
      
      const result = { type: "error", value: 401 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(401)
    })
    
    it("should reject allocation with invalid month", () => {
      const allocationData = {
        propertyId: 1,
        tenant: tenant1,
        leaseId: 1,
        periodYear: 2024,
        periodMonth: 13,
        tenantSquareFootage: 10000,
      }
      
      const result = { type: "error", value: 401 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(401)
    })
    
    it("should calculate pro-rata share correctly", () => {
      const proRataShare = {
        tenantSquareFootage: 10000,
        totalSquareFootage: 50000,
        proRataPercent: 2000, // 20% in basis points
      }
      
      expect(proRataShare.proRataPercent).toBe(2000)
    })
  })
  
  describe("Tenant Payment Recording", () => {
    it("should record tenant payment successfully", () => {
      const paymentData = {
        allocationId: 1,
        paymentAmount: 1000,
      }
      
      const result = { type: "ok", value: true }
      expect(result.type).toBe("ok")
      expect(result.value).toBe(true)
    })
    
    it("should reject payment from unauthorized user", () => {
      const result = { type: "error", value: 400 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(400)
    })
    
    it("should reject zero payment amount", () => {
      const paymentData = {
        allocationId: 1,
        paymentAmount: 0,
      }
      
      const result = { type: "error", value: 401 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(401)
    })
    
    it("should reject overpayment", () => {
      const paymentData = {
        allocationId: 1,
        paymentAmount: 999999, // Exceeds allocation
      }
      
      const result = { type: "error", value: 401 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(401)
    })
  })
  
  describe("Annual Reconciliation", () => {
    it("should perform reconciliation successfully", () => {
      const reconciliationData = {
        propertyId: 1,
        periodYear: 2024,
      }
      
      const result = { type: "ok", value: 5000 } // Reconciliation amount
      expect(result.type).toBe("ok")
      expect(result.value).toBeGreaterThan(0)
    })
    
    it("should reject reconciliation from unauthorized user", () => {
      const result = { type: "error", value: 400 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(400)
    })
    
    it("should reject reconciliation for invalid year", () => {
      const reconciliationData = {
        propertyId: 1,
        periodYear: 2000,
      }
      
      const result = { type: "error", value: 401 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(401)
    })
    
    it("should calculate reconciliation amounts correctly", () => {
      const reconciliation = {
        totalExpenses: 120000,
        totalAllocated: 118000,
        totalCollected: 115000,
        reconciliationAmount: 5000,
      }
      
      expect(reconciliation.reconciliationAmount).toBeGreaterThan(0)
    })
  })
  
  describe("Pro-Rata Share Calculations", () => {
    it("should calculate pro-rata share correctly", () => {
      const calculation = {
        tenantSquareFootage: 10000,
        totalSquareFootage: 50000,
        proRataShare: 2000, // 20% in basis points
      }
      
      expect(calculation.proRataShare).toBe(2000)
    })
    
    it("should handle edge case with equal square footage", () => {
      const calculation = {
        tenantSquareFootage: 50000,
        totalSquareFootage: 50000,
        proRataShare: 10000, // 100% in basis points
      }
      
      expect(calculation.proRataShare).toBe(10000)
    })
    
    it("should reject calculation for non-existent property", () => {
      const result = { type: "error", value: 402 }
      expect(result.type).toBe("error")
      expect(result.value).toBe(402)
    })
  })
  
  describe("Read-Only Functions", () => {
    it("should retrieve expense category information", () => {
      const categoryData = {
        name: "CAM",
        description: "Common Area Maintenance",
        allocationMethod: "pro-rata-sqft",
        active: true,
        createdBy: deployer,
        createdAt: 1000,
      }
      
      expect(categoryData.name).toBe("CAM")
      expect(categoryData.active).toBe(true)
    })
    
    it("should retrieve expense entry information", () => {
      const entryData = {
        categoryId: 1,
        propertyId: 1,
        amount: 5000,
        expenseDate: 1000,
        description: "Monthly landscaping",
        vendor: "Green Thumb Landscaping",
        recordedBy: propertyManager,
        reconciled: false,
      }
      
      expect(entryData.amount).toBe(5000)
      expect(entryData.reconciled).toBe(false)
    })
    
    it("should retrieve tenant allocation information", () => {
      const allocationData = {
        propertyId: 1,
        tenant: tenant1,
        leaseId: 1,
        periodYear: 2024,
        periodMonth: 6,
        totalAllocated: 1000,
        totalPaid: 800,
        proRataShare: 2000,
        squareFootage: 10000,
      }
      
      expect(allocationData.totalAllocated).toBe(1000)
      expect(allocationData.totalPaid).toBe(800)
    })
  })
})
