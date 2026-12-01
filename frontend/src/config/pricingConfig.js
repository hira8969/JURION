export const defaultPackages = [
  { code: "MINI", name: "Mini", pricePaise: 9900, credits: 750, popular: false },
  { code: "STARTER", name: "Starter", pricePaise: 19900, credits: 1600, popular: false },
  { code: "PROFESSIONAL", name: "Professional", pricePaise: 49900, credits: 4400, popular: true },
  { code: "ADVANCED", name: "Advanced", pricePaise: 99900, credits: 9500, popular: false },
  { code: "POWER", name: "Power", pricePaise: 199900, credits: 20000, popular: false },
];

export function formatRupees(paise) {
  return `₹${Math.round(Number(paise || 0) / 100).toLocaleString("en-IN")}`;
}

