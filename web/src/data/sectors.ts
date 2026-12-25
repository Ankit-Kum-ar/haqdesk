export interface SectorItem {
  code: string;
  label: string;
  examples: string;
}

export const SUPPORTED_SECTORS: SectorItem[] = [
  { code: "DGCA_CAR", label: "DGCA CAR", examples: "IndiGo, Air India" },
  {
    code: "ECOMMERCE_RULES_2020",
    label: "E-Commerce 2020",
    examples: "Amazon, Flipkart, Swiggy, Zepto",
  },
  { code: "CPA_2019_WARRANTY", label: "CPA 2019", examples: "LG, Samsung" },
  { code: "TRAI_TELECOM", label: "TRAI 2012", examples: "Airtel" },
  { code: "RBI_OMBUDSMAN", label: "RBI Ombudsman", examples: "HDFC Bank, UPI" },
];
