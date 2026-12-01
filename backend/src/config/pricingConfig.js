const pricingConfig = {
  currency: "INR",
  defaultPackages: [
    { code: "MINI", name: "Mini", pricePaise: 9900, credits: 750, bonusCredits: 0, popular: false, sortOrder: 1 },
    { code: "STARTER", name: "Starter", pricePaise: 19900, credits: 1600, bonusCredits: 0, popular: false, sortOrder: 2 },
    { code: "PROFESSIONAL", name: "Professional", pricePaise: 49900, credits: 4400, bonusCredits: 0, popular: true, sortOrder: 3 },
    { code: "ADVANCED", name: "Advanced", pricePaise: 99900, credits: 9500, bonusCredits: 0, popular: false, sortOrder: 4 },
    { code: "POWER", name: "Power", pricePaise: 199900, credits: 20000, bonusCredits: 0, popular: false, sortOrder: 5 },
  ],
};

module.exports = pricingConfig;

