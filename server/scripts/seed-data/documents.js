export const personDocuments = [
  { email: "ravi.kumar@example.com", ownerType: "driver", kind: "licence", status: "verified" },
  { email: "ravi.kumar@example.com", ownerType: "driver", kind: "idProof", status: "verified" },
  { email: "suresh.yadav@example.com", ownerType: "driver", kind: "licence", status: "verified" },
  { email: "suresh.yadav@example.com", ownerType: "driver", kind: "idProof", status: "verified" },
  { email: "imran.khan@example.com", ownerType: "driver", kind: "licence", status: "pending" },
  { email: "imran.khan@example.com", ownerType: "driver", kind: "idProof", status: "pending" },

  {
    email: "aarav.sharma@example.com",
    ownerType: "user",
    kind: "licence",
    status: "verified",
    licenceNumber: "KA0320180023456",
    expiresAt: "2038-04-12",
  },
  {
    email: "priya.nair@example.com",
    ownerType: "user",
    kind: "licence",
    status: "pending",
    licenceNumber: "MH0120190034567",
    expiresAt: "2039-08-21",
  },
  { email: "rohan.mehta@example.com", ownerType: "user", kind: "idProof", status: "pending" },
  {
    email: "sneha.iyer@example.com",
    ownerType: "user",
    kind: "licence",
    status: "rejected",
    reason: "The photo is blurry. Please upload a clear photo of the front side.",
    licenceNumber: "TN0920170045678",
    expiresAt: "2037-02-03",
  },
];

export const carDocuments = [
  {
    registration: "MH12HC2404",
    kind: "insurance",
    status: "verified",
    expiresAt: "2027-03-31",
    insurer: "Sample General Insurance",
  },
  { registration: "MH12HC2404", kind: "registration", status: "verified", expiresAt: "2039-03-31" },
  {
    registration: "DL08TI2210",
    kind: "insurance",
    status: "verified",
    expiresAt: "2026-01-15",
    insurer: "Sample Motor Insurance",
  },
  {
    registration: "MH01MX2308",
    kind: "insurance",
    status: "pending",
    expiresAt: "2027-06-30",
    insurer: "Sample General Insurance",
  },
  { registration: "MH12MT2309", kind: "pollution", status: "pending", expiresAt: "2027-01-20" },
  { registration: "DL05HC2305", kind: "registration", status: "pending", expiresAt: "2038-03-31" },
];
